import { presentCategory } from '#presenters/menu'
import {
  createCategory,
  deleteCategory,
  listCategories,
  renameCategory,
} from '#services/menu_service'
import { restaurantOf } from '#services/restaurant_service'
import { categoryValidator } from '#validators/menu'
import type { HttpContext } from '@adonisjs/core/http'

/** El restaurante sale siempre de la sesión, nunca de la URL ni del cuerpo. */
export default class CategoriesController {
  async index({ auth }: HttpContext) {
    const categories = await listCategories(await restaurantOf(auth.getUserOrFail()))
    return categories.map(presentCategory)
  }

  async store({ auth, request, response }: HttpContext) {
    const { name } = await request.validateUsing(categoryValidator)
    const category = await createCategory(await restaurantOf(auth.getUserOrFail()), name)
    return response.created(presentCategory(category))
  }

  async update({ auth, params, request }: HttpContext) {
    const { name } = await request.validateUsing(categoryValidator)
    const restaurant = await restaurantOf(auth.getUserOrFail())
    return presentCategory(await renameCategory(restaurant, params.id, name))
  }

  async destroy({ auth, params, response }: HttpContext) {
    await deleteCategory(await restaurantOf(auth.getUserOrFail()), params.id)
    return response.noContent()
  }
}
