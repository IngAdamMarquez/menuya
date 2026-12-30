import type { MenuDraft } from '#extraction/menu_draft'

/** El borrador de ejemplo del readme (sección 3.2): un platillo claro y otro con el precio ilegible. */
export const draft: MenuDraft = {
  categories: [
    {
      name: 'Pastas',
      dishes: [
        {
          name: 'Carbonara Clásica',
          description: 'Spaghetti con panceta, yema y parmesano',
          priceCents: 18500,
          confidence: 'high',
          issues: [],
        },
        {
          name: 'Arrabiata Picante',
          description: null,
          priceCents: null,
          confidence: 'low',
          issues: ['price_unreadable'],
        },
      ],
    },
  ],
  warnings: ['La segunda foto está cortada por el borde derecho'],
}
