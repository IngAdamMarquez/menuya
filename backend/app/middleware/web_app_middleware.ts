import env from '#start/env'
import app from '@adonisjs/core/services/app'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { defineConfig } from '@adonisjs/static'
import StaticMiddleware from '@adonisjs/static/static_middleware'
import { join, relative } from 'node:path'

/** Las pantallas compiladas. En desarrollo las entrega Vite y WEB_DIR no se define. */
const webDir = env.get('WEB_DIR')
const folder = webDir ? app.makePath(webDir) : null

const files =
  folder &&
  new StaticMiddleware(
    folder,
    defineConfig({ headers: (path) => ({ 'Cache-Control': cacheFor(relative(folder, path)) }) })
  )

/** Lo de `assets/` lleva la versión en el nombre, así que nunca cambia. Lo demás se comprueba. */
function cacheFor(file: string): string {
  return file.startsWith('assets') ? 'public, max-age=31536000, immutable' : 'no-cache'
}

const isApi = (path: string) => path === '/api' || path.startsWith('/api/')
const isFile = (path: string) => /\.[^/]*$/.test(path)

/** En producción, el mismo servidor que atiende la API entrega las pantallas. */
export default class WebAppMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const { request, response } = ctx
    const path = request.url()
    if (!folder || !files || isApi(path) || !['GET', 'HEAD'].includes(request.method())) {
      return next()
    }

    response.header('X-Frame-Options', 'DENY')
    response.header('X-Content-Type-Options', 'nosniff')
    if (isFile(path)) return files.handle(ctx, next)

    // Cualquier otra dirección es una pantalla: la misma página, y ella decide qué enseñar.
    response.header('Cache-Control', cacheFor('index.html'))
    return response.download(join(folder, 'index.html'), true)
  }
}
