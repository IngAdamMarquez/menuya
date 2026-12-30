import type { MenuDraft } from '#extraction/menu_draft'

/**
 * El borrador que devuelve la IA grabada en desarrollo, en la demostración y en los tests.
 * Es inventado: se cambiará por una respuesta real cuando se midan las cartas de `evals/`.
 */
export const recordedDraft: MenuDraft = {
  categories: [
    {
      name: 'Entradas',
      dishes: [
        {
          name: 'Bruschetta de la casa',
          description: 'Pan tostado con jitomate, albahaca y aceite de oliva',
          priceCents: 9500,
          confidence: 'high',
          issues: [],
        },
        {
          name: 'Sopa del día',
          description: null,
          priceCents: null,
          confidence: 'high',
          issues: ['price_missing'],
        },
      ],
    },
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
          description: 'Rigatoni con salsa de tomate picante, ajo y chile rojo',
          priceCents: null,
          confidence: 'low',
          issues: ['price_unreadable'],
        },
        {
          name: 'Lasaña de verduras',
          description: 'Calabaza, espinaca y queso ricotta',
          priceCents: 17000,
          confidence: 'high',
          issues: [],
        },
      ],
    },
    {
      name: 'Bebidas',
      dishes: [
        {
          name: 'Agua de jamaica',
          description: 'Vaso de medio litro',
          priceCents: 3500,
          confidence: 'high',
          issues: [],
        },
        {
          name: 'Limonada mineral',
          description: null,
          priceCents: 4500,
          confidence: 'low',
          issues: ['name_unclear'],
        },
      ],
    },
  ],
  warnings: ['La foto está cortada por el borde derecho: revisa los precios de las pastas'],
}
