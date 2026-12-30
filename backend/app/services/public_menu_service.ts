import Restaurant from '#models/restaurant'
import db from '@adonisjs/lucid/services/db'

/**
 * El menú que ve el comensal. Sin publicar no se encuentra, igual que si no existiera.
 *
 * Todas las consultas ven la base en el mismo instante (`repeatable read`): si no, quien abriera la
 * liga justo mientras el dueño sustituye su menú lo vería vacío.
 */
export function publishedMenu(slug: string): Promise<Restaurant> {
  return db.transaction(
    (trx) =>
      Restaurant.query({ client: trx })
        .where('slug', slug)
        .whereNotNull('publishedAt')
        .preload('categories', (categories) =>
          categories
            .orderBy('position')
            .orderBy('id')
            .preload('dishes', (dishes) => dishes.orderBy('position').orderBy('id'))
        )
        .firstOrFail(),
    { isolationLevel: 'repeatable read' }
  )
}
