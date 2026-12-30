/*
| Rutas de la API. Todas cuelgan de /api/v1 y cada ticket añade las suyas.
*/

import { SLUG_PATTERN } from '#services/slug'
import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const AuthController = () => import('#controllers/auth_controller')
const CategoriesController = () => import('#controllers/categories_controller')
const DishesController = () => import('#controllers/dishes_controller')
const MenuImportsController = () => import('#controllers/menu_imports_controller')
const PublicMenusController = () => import('#controllers/public_menus_controller')
const RestaurantController = () => import('#controllers/restaurant_controller')

/** Un id que no cabe en la base tampoco existe: responde 404 sin llegar a consultarla. */
const id = { match: /^\d{1,15}$/, cast: Number }

router
  .group(() => {
    // Para cualquiera con la liga: sin sesión, y por eso sin cookies.
    router.get('/public/menus/:slug', [PublicMenusController, 'show']).where('slug', SLUG_PATTERN)

    // Todo lo demás usa la sesión, con su protección CSRF.
    router
      .group(() => {
        router.post('/auth/register', [AuthController, 'register'])
        router.post('/auth/login', [AuthController, 'login'])

        // El panel: todo lo que cuelga de aquí exige sesión.
        router
          .group(() => {
            router.post('/auth/logout', [AuthController, 'logout'])
            router.get('/restaurant', [RestaurantController, 'show'])
            router.patch('/restaurant', [RestaurantController, 'update'])
            router.post('/restaurant/publish', [RestaurantController, 'publish'])
            router.post('/restaurant/unpublish', [RestaurantController, 'unpublish'])

            router.get('/categories', [CategoriesController, 'index'])
            router.post('/categories', [CategoriesController, 'store'])
            router.patch('/categories/:id', [CategoriesController, 'update']).where('id', id)
            router.delete('/categories/:id', [CategoriesController, 'destroy']).where('id', id)

            router.get('/dishes', [DishesController, 'index'])
            router.post('/dishes', [DishesController, 'store'])
            router.patch('/dishes/:id', [DishesController, 'update']).where('id', id)
            router.delete('/dishes/:id', [DishesController, 'destroy']).where('id', id)

            router.post('/menu-imports', [MenuImportsController, 'store'])
            router.get('/menu-imports/:id', [MenuImportsController, 'show']).where('id', id)
            router
              .post('/menu-imports/:id/confirm', [MenuImportsController, 'confirm'])
              .where('id', id)
            router
              .post('/menu-imports/:id/discard', [MenuImportsController, 'discard'])
              .where('id', id)
          })
          .use(middleware.auth())
      })
      .use([middleware.session(), middleware.shield(), middleware.initializeAuth()])
  })
  .prefix('/api/v1')
