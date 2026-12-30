import { ApiError, fieldError, violatesUnique } from '#exceptions/api_error'
import Restaurant from '#models/restaurant'
import type User from '#models/user'
import { countDishes } from '#services/menu_service'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'

export interface RestaurantChanges {
  name?: string
  tagline?: string | null
  primaryColor?: string
  slug?: string
}

export function restaurantOf(owner: User): Promise<Restaurant> {
  return Restaurant.query().where('ownerId', owner.id).firstOrFail()
}

/**
 * Cambia el restaurante con su fila bloqueada: publicar y cambiar la dirección a la vez no deben
 * cruzarse. Guarda todos los cambios o ninguno.
 */
function changeRestaurant(
  owner: User,
  change: (restaurant: Restaurant, trx: TransactionClientContract) => void | Promise<void>
): Promise<Restaurant> {
  return db.transaction(async (trx) => {
    const restaurant = await Restaurant.query({ client: trx })
      .where('ownerId', owner.id)
      .forUpdate()
      .firstOrFail()
    await change(restaurant, trx)
    return restaurant.save()
  })
}

export async function updateRestaurant(
  owner: User,
  changes: RestaurantChanges
): Promise<Restaurant> {
  try {
    return await changeRestaurant(owner, (restaurant) => {
      const changesSlug = changes.slug !== undefined && changes.slug !== restaurant.slug
      if (changesSlug && restaurant.slugLockedAt) {
        throw new ApiError(
          409,
          'slug_locked',
          'La dirección del menú ya no se puede cambiar: rompería los QR impresos'
        )
      }
      restaurant.merge(changes)
    })
  } catch (error) {
    if (violatesUnique(error, 'restaurants_slug_unique')) {
      throw fieldError('slug', 'Esa dirección ya está ocupada')
    }
    throw error
  }
}

/** La primera vez fija también la dirección, para siempre: a partir de ahí puede haber QR impresos. */
export function publishMenu(owner: User): Promise<Restaurant> {
  return changeRestaurant(owner, async (restaurant, trx) => {
    if ((await countDishes(restaurant, trx)) === 0) {
      throw new ApiError(
        422,
        'empty_menu',
        'Agrega al menos un platillo para poder publicar tu menú'
      )
    }
    const now = DateTime.now()
    restaurant.publishedAt ??= now
    restaurant.slugLockedAt ??= now
  })
}

/** El menú deja de verse, pero no se borra nada y conserva su dirección. */
export function unpublishMenu(owner: User): Promise<Restaurant> {
  return changeRestaurant(owner, (restaurant) => {
    restaurant.publishedAt = null
  })
}
