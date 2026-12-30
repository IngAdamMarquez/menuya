import type User from '#models/user'
import { saveUpload, uploadPath } from '#services/upload_storage'
import { draft } from '#tests/support/drafts'
import db from '@adonisjs/lucid/services/db'

/** Inserta una importación directamente en la base, con la fecha y el estado que pida el test. */
export async function insertImport(
  restaurantId: number,
  overrides: Record<string, unknown> = {}
): Promise<number> {
  const [row] = await db
    .table('menu_imports')
    .insert({
      restaurant_id: restaurantId,
      status: 'processing',
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    })
    .returning('id')
  return Number(row.id)
}

/** Deja un borrador listo para revisar, con sus dos fotos en el disco. */
export async function insertDraft(owner: User, overrides: Record<string, unknown> = {}) {
  const id = await insertImport(owner.restaurant.id, { status: 'ready', draft, ...overrides })
  const paths: string[] = []
  for (const position of [0, 1]) {
    const contents = Buffer.from('una foto')
    const storagePath = await saveUpload(contents, 'image/jpeg')
    await db.table('menu_import_files').insert({
      menu_import_id: id,
      storage_path: storagePath,
      mime_type: 'image/jpeg',
      size_bytes: contents.length,
      position,
    })
    paths.push(uploadPath(storagePath))
  }
  return { id, paths }
}
