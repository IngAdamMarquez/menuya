import env from '#start/env'
import { defineConfig } from '@adonisjs/cors'

const frontendUrl = env.get('FRONTEND_URL')

/**
 * Solo hace falta en desarrollo, donde Vite corre en otro puerto. En producción la SPA y la API
 * comparten origen, FRONTEND_URL no se define y no se permite ningún origen ajeno.
 */
const corsConfig = defineConfig({
  enabled: true,
  origin: frontendUrl ? [frontendUrl] : [],
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
  headers: true,
  exposeHeaders: [],
  credentials: true,
  maxAge: 90,
})

export default corsConfig
