import { MenuExtractor } from '#extraction/menu_extractor'
import { presentMenuImport } from '#presenters/menu_import'
import { readMenuFiles } from '#services/menu_files'
import { confirmImport, discardImport, findImport, importMenu } from '#services/menu_import_service'
import { restaurantOf } from '#services/restaurant_service'
import { confirmedMenuValidator } from '#validators/menu'
import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

/** El restaurante sale siempre de la sesión, nunca de la URL ni del cuerpo. */
export default class MenuImportsController {
  @inject()
  async store({ auth, request, response }: HttpContext, extractor: MenuExtractor) {
    const files = await readMenuFiles(request)
    const restaurant = await restaurantOf(auth.getUserOrFail())
    const menuImport = await importMenu(restaurant, files, extractor)
    return response.created(presentMenuImport(menuImport))
  }

  async show({ auth, params }: HttpContext) {
    const restaurant = await restaurantOf(auth.getUserOrFail())
    return presentMenuImport(await findImport(restaurant, params.id))
  }

  async confirm({ auth, params, request }: HttpContext) {
    const { categories } = await request.validateUsing(confirmedMenuValidator)
    const restaurant = await restaurantOf(auth.getUserOrFail())
    return confirmImport(restaurant, params.id, categories)
  }

  async discard({ auth, params, response }: HttpContext) {
    await discardImport(await restaurantOf(auth.getUserOrFail()), params.id)
    return response.noContent()
  }
}
