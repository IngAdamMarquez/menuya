import User from '#models/user'
import { presentAccount } from '#presenters/account'
import { registerOwner } from '#services/account_service'
import { countDishes } from '#services/menu_service'
import { restaurantOf } from '#services/restaurant_service'
import { loginValidator, registerValidator } from '#validators/auth'
import type { HttpContext } from '@adonisjs/core/http'

export default class AuthController {
  async register({ request, response, auth }: HttpContext) {
    const user = await registerOwner(await request.validateUsing(registerValidator))
    await auth.use('web').login(user)
    return response.created(presentAccount(user, user.restaurant, 0))
  }

  async login({ request, auth }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)
    const user = await User.verifyCredentials(email, password)
    await auth.use('web').login(user)
    const restaurant = await restaurantOf(user)
    return presentAccount(user, restaurant, await countDishes(restaurant))
  }

  async logout({ response, auth }: HttpContext) {
    await auth.use('web').logout()
    return response.noContent()
  }
}
