import type Restaurant from '#models/restaurant'
import { presentRestaurant } from '#presenters/account'
import { countDishes } from '#services/menu_service'
import {
  publishMenu,
  restaurantOf,
  unpublishMenu,
  updateRestaurant,
} from '#services/restaurant_service'
import { updateRestaurantValidator } from '#validators/restaurant'
import type { HttpContext } from '@adonisjs/core/http'

/** El restaurante sale siempre de la sesión, nunca de la URL ni del cuerpo. */
export default class RestaurantController {
  async show({ auth }: HttpContext) {
    return present(await restaurantOf(auth.getUserOrFail()))
  }

  async update({ auth, request }: HttpContext) {
    const changes = await request.validateUsing(updateRestaurantValidator)
    return present(await updateRestaurant(auth.getUserOrFail(), changes))
  }

  async publish({ auth }: HttpContext) {
    return present(await publishMenu(auth.getUserOrFail()))
  }

  async unpublish({ auth }: HttpContext) {
    return present(await unpublishMenu(auth.getUserOrFail()))
  }
}

async function present(restaurant: Restaurant) {
  return presentRestaurant(restaurant, await countDishes(restaurant))
}
