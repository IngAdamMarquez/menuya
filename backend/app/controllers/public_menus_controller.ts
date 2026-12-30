import { presentPublicMenu } from '#presenters/public_menu'
import { publishedMenu } from '#services/public_menu_service'
import type { HttpContext } from '@adonisjs/core/http'

export default class PublicMenusController {
  async show({ params, response }: HttpContext) {
    // Antes de buscar, para que tampoco se guarde un «no disponible»: puede publicarse enseguida.
    response.header('Cache-Control', 'no-store')
    return presentPublicMenu(await publishedMenu(params.slug))
  }
}
