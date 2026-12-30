import { ApiError } from '#exceptions/api_error'
import type { MenuDraft } from '#extraction/menu_draft'
import { ExtractionError, type MenuExtractor, type StoredFile } from '#extraction/menu_extractor'
import MenuImport from '#models/menu_import'
import Restaurant from '#models/restaurant'
import type { MenuFile } from '#services/menu_files'
import { type NewCategory, replaceMenu } from '#services/menu_service'
import { deleteUpload, saveUpload, uploadPath } from '#services/upload_storage'
import logger from '@adonisjs/core/services/logger'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'

const MAX_IMPORTS_PER_HOUR = 10

/** La IA tiene 90 s: si a los 5 minutos no hay respuesta, el servidor se paró a la mitad. */
const MAX_MINUTES_PROCESSING = 5

const FAILURES = {
  extraction_failed: 'No pudimos leer tu carta. Inténtalo de nuevo',
  timeout: 'Leer tu carta está tardando demasiado. Inténtalo de nuevo',
}

/**
 * Guarda la carta y le pide el borrador a la IA. Cada intento queda registrado, salga bien o mal.
 * El menú no cambia: para eso el dueño tiene que confirmar el borrador.
 */
export async function importMenu(
  restaurant: Restaurant,
  files: MenuFile[],
  extractor: MenuExtractor
): Promise<MenuImport> {
  const menuImport = await startImport(restaurant)
  const startedAt = performance.now()
  try {
    const { draft, ...usage } = await extractor.extract(await storeFiles(menuImport, files))
    menuImport.merge(usage)
    if (countDishes(draft) === 0) {
      throw new ApiError(422, 'unreadable', 'No encontramos platillos en esa imagen')
    }
    menuImport.merge({ draft, status: 'ready', durationMs: elapsed(startedAt) })
    return await menuImport.save()
  } catch (error) {
    const failure = toApiError(error)
    await failImport(menuImport, failure.code, elapsed(startedAt))
    throw failure
  }
}

/** Una importación que se quedó a medias se da por fallida al consultarla. */
export async function findImport(restaurant: Restaurant, id: number): Promise<MenuImport> {
  const menuImport = await importsOf(restaurant).where('id', id).firstOrFail()
  const oldest = DateTime.now().minus({ minutes: MAX_MINUTES_PROCESSING })
  if (menuImport.status === 'processing' && menuImport.createdAt < oldest) {
    await failImport(menuImport, 'timeout')
  }
  return menuImport
}

/** Sustituye el menú por el borrador revisado, entero o nada. */
export async function confirmImport(restaurant: Restaurant, id: number, categories: NewCategory[]) {
  const { menuImport, summary } = await db.transaction(async (trx) => {
    const draft = await lockDraft(restaurant, id, trx)
    const created = await replaceMenu(restaurant, categories, id, trx)
    await draft.merge({ status: 'confirmed', confirmedAt: DateTime.now() }).save()
    return { menuImport: draft, summary: created }
  })
  await deleteFiles(menuImport)
  return summary
}

export async function discardImport(restaurant: Restaurant, id: number): Promise<void> {
  const menuImport = await db.transaction(async (trx) => {
    const draft = await lockDraft(restaurant, id, trx)
    return draft.merge({ status: 'discarded' }).save()
  })
  await deleteFiles(menuImport)
}

function importsOf(restaurant: Restaurant, trx?: TransactionClientContract) {
  return MenuImport.query({ client: trx }).where('restaurantId', restaurant.id)
}

/** De uno en uno por restaurante: dos peticiones a la vez no deben pisarse. */
async function lockRestaurant(restaurant: Restaurant, trx: TransactionClientContract) {
  await Restaurant.query({ client: trx }).where('id', restaurant.id).forUpdate().firstOrFail()
}

/** El borrador, si sigue pendiente de revisar. */
async function lockDraft(
  restaurant: Restaurant,
  id: number,
  trx: TransactionClientContract
): Promise<MenuImport> {
  await lockRestaurant(restaurant, trx)
  const menuImport = await importsOf(restaurant, trx).where('id', id).firstOrFail()
  if (menuImport.status !== 'ready') {
    throw new ApiError(409, 'not_ready', 'Este borrador no está pendiente de revisar')
  }
  return menuImport
}

/** Apunta el intento, si queda alguno en la última hora. */
async function startImport(restaurant: Restaurant): Promise<MenuImport> {
  return db.transaction(async (trx) => {
    // Dos subidas a la vez no deben colarse por el último hueco.
    await lockRestaurant(restaurant, trx)

    const recent = await importsOf(restaurant, trx)
      .where('createdAt', '>', DateTime.now().minus({ hours: 1 }).toJSDate())
      .orderBy('createdAt', 'desc')
      .limit(MAX_IMPORTS_PER_HOUR)
    if (recent.length === MAX_IMPORTS_PER_HOUR) {
      throw rateLimited(recent[MAX_IMPORTS_PER_HOUR - 1].createdAt)
    }
    return MenuImport.create({ restaurantId: restaurant.id, status: 'processing' }, { client: trx })
  })
}

/** El hueco se abre cuando el intento más antiguo de los diez cumple una hora. */
function rateLimited(oldest: DateTime) {
  const seconds = Math.max(1, Math.ceil(oldest.plus({ hours: 1 }).diffNow().as('seconds')))
  const minutes = Math.ceil(seconds / 60)
  return new ApiError(
    429,
    'rate_limited',
    `Llegaste al máximo de ${MAX_IMPORTS_PER_HOUR} cartas por hora. Inténtalo en ${minutes} min`,
    { headers: { 'Retry-After': String(seconds) } }
  )
}

async function storeFiles(menuImport: MenuImport, files: MenuFile[]): Promise<StoredFile[]> {
  const stored: StoredFile[] = []
  for (const [position, { contents, mimeType }] of files.entries()) {
    const storagePath = await saveUpload(contents, mimeType)
    await menuImport
      .related('files')
      .create({ storagePath, mimeType, sizeBytes: contents.length, position })
    stored.push({ path: uploadPath(storagePath), mimeType })
  }
  return stored
}

/** Sin borrador no hay nada que comparar con las fotos: se borran. */
async function failImport(
  menuImport: MenuImport,
  errorCode: string,
  durationMs: number | null = null
) {
  await menuImport.merge({ status: 'failed', errorCode, durationMs }).save()
  await deleteFiles(menuImport)
}

/** Si una foto no se deja borrar, el dueño no tiene la culpa: queda apuntada y en el registro. */
async function deleteFiles(menuImport: MenuImport): Promise<void> {
  const files = await menuImport.related('files').query()
  for (const file of files) {
    try {
      await deleteUpload(file.storagePath)
      await file.delete()
    } catch (error) {
      logger.error({ err: error, menuImportId: menuImport.id }, 'No se pudo borrar una foto')
    }
  }
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  const code = error instanceof ExtractionError ? error.code : 'extraction_failed'
  return new ApiError(502, code, FAILURES[code], { cause: error })
}

const elapsed = (startedAt: number) => Math.round(performance.now() - startedAt)

function countDishes(draft: MenuDraft): number {
  return draft.categories.reduce((total, { dishes }) => total + dishes.length, 0)
}
