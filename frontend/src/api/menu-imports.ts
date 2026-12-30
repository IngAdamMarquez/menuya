import { api } from './client'
import type { DishForm } from './menu'

export type DishIssue = 'price_unreadable' | 'price_missing' | 'name_unclear' | 'maybe_duplicate'

export interface DraftDish {
  name: string
  description: string | null
  /** `null` si la IA no lo pudo leer. */
  priceCents: number | null
  confidence: 'high' | 'low'
  issues: DishIssue[]
}

/** Lo que leyó la IA, sin las correcciones del dueño. */
export interface MenuDraft {
  categories: { name: string; dishes: DraftDish[] }[]
  /** Problemas generales de las fotos, ya escritos para el dueño. */
  warnings: string[]
}

export interface MenuImport {
  id: number
  status: 'processing' | 'ready' | 'confirmed' | 'discarded' | 'failed'
  draft: MenuDraft | null
}

/** El menú completo, ya revisado. */
export interface ReviewedMenu {
  categories: { name: string; dishes: DishForm[] }[]
}

/** Sube la carta y espera a que la IA la lea: puede tardar cerca de un minuto. */
export function importMenu(files: File[]) {
  const form = new FormData()
  for (const file of files) form.append('files', file)
  return api<MenuImport>('POST', '/menu-imports', form)
}

export const getMenuImport = (id: number) => api<MenuImport>('GET', `/menu-imports/${id}`)

/** Sustituye el menú actual por el revisado. */
export const confirmMenuImport = (id: number, menu: ReviewedMenu) =>
  api<{ categoriesCreated: number; dishesCreated: number }>(
    'POST',
    `/menu-imports/${id}/confirm`,
    menu,
  )

export const discardMenuImport = (id: number) => api<void>('POST', `/menu-imports/${id}/discard`)
