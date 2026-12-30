import { z } from 'zod'

/**
 * La forma del borrador que se le exige a la IA (readme, sección 3.2). La comparten la columna
 * `menu_imports.draft`, el extractor y la confirmación.
 */

const DraftDishSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).nullable(),
  // Centavos. `null` = no se pudo leer: lo escribe el dueño al revisar.
  priceCents: z.int().min(0).nullable(),
  confidence: z.enum(['high', 'low']),
  issues: z.array(z.enum(['price_unreadable', 'price_missing', 'name_unclear', 'maybe_duplicate'])),
})

const DraftCategorySchema = z.object({
  name: z.string().min(1).max(60),
  dishes: z.array(DraftDishSchema),
})

export const MenuDraftSchema = z.object({
  categories: z.array(DraftCategorySchema),
  warnings: z.array(z.string()),
})

export type MenuDraft = z.infer<typeof MenuDraftSchema>
