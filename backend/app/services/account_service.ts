import { fieldError, violatesUnique } from '#exceptions/api_error'
import Restaurant from '#models/restaurant'
import User from '#models/user'
import { firstFreeSlug, slugFromName } from '#services/slug'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export interface Registration {
  email: string
  password: string
  fullName: string
  restaurantName: string
}

const MAX_ATTEMPTS = 10

/**
 * Crea la cuenta y su restaurante, o ninguno de los dos.
 *
 * Quien decide si un correo o un slug están ocupados es la base de datos: dos registros simultáneos
 * podrían ver libre el mismo slug. Si otro se adelanta, se repite con el siguiente sufijo.
 */
export async function registerOwner(registration: Registration): Promise<User> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.transaction((trx) => createAccount(registration, trx))
    } catch (error) {
      if (violatesUnique(error, 'users_email_unique')) {
        throw fieldError('email', 'Ya hay una cuenta con este correo')
      }
      if (!violatesUnique(error, 'restaurants_slug_unique') || attempt === MAX_ATTEMPTS) {
        throw error
      }
    }
  }
}

async function createAccount(
  { email, password, fullName, restaurantName }: Registration,
  trx: TransactionClientContract
) {
  const user = await User.create({ email, password, fullName }, { client: trx })
  const slug = await availableSlug(slugFromName(restaurantName), trx)
  const restaurant = await user.related('restaurant').create({ name: restaurantName, slug })
  // Trae los valores que pone la base, como el color por defecto.
  await restaurant.refresh()
  user.$setRelated('restaurant', restaurant)
  return user
}

async function availableSlug(slug: string, trx: TransactionClientContract) {
  // Prefijo corto para incluir también los sufijos que recortan la base.
  const similar = await Restaurant.query({ client: trx })
    .select('slug')
    .whereLike('slug', `${slug.slice(0, 40)}%`)
  return firstFreeSlug(slug, new Set(similar.map((restaurant) => restaurant.slug)))
}
