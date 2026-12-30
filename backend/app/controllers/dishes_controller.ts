import { presentDish } from '#presenters/menu'
import { createDish, deleteDish, listDishes, updateDish } from '#services/menu_service'
import { restaurantOf } from '#services/restaurant_service'
import { createDishValidator, updateDishValidator } from '#validators/menu'
import type { HttpContext } from '@adonisjs/core/http'

/** El restaurante sale siempre de la sesión, nunca de la URL ni del cuerpo. */
export default class DishesController {
  async index({ auth }: HttpContext) {
    const dishes = await listDishes(await restaurantOf(auth.getUserOrFail()))
    return dishes.map(presentDish)
  }

  async store({ auth, request, response }: HttpContext) {
    const dish = await request.validateUsing(createDishValidator)
    const restaurant = await restaurantOf(auth.getUserOrFail())
    return response.created(presentDish(await createDish(restaurant, dish)))
  }

  async update({ auth, params, request }: HttpContext) {
    const changes = await request.validateUsing(updateDishValidator)
    const restaurant = await restaurantOf(auth.getUserOrFail())
    return presentDish(await updateDish(restaurant, params.id, changes))
  }

  async destroy({ auth, params, response }: HttpContext) {
    await deleteDish(await restaurantOf(auth.getUserOrFail()), params.id)
    return response.noContent()
  }
}
