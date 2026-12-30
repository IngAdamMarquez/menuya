/*
| Variables de entorno, validadas al arrancar.
| El archivo .env es único y vive en la raíz del repo: lo comparten el backend y compose.yaml.
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // Aplicación
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),

  // Sesión
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory'] as const),

  // Origen del frontend en desarrollo. En producción van en el mismo origen y no se define.
  FRONTEND_URL: Env.schema.string.optional({ format: 'url', tld: false }),

  // PostgreSQL
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.secret(),
  DB_DATABASE: Env.schema.string(),
  // Conexión cifrada, para una base de datos que está fuera de este equipo.
  DB_SSL: Env.schema.boolean.optional(),
  // El servidor pone las tablas al día al arrancar. En desarrollo se hace a mano.
  MIGRATE_ON_START: Env.schema.boolean.optional(),

  // Lectura de cartas: `fake` responde un borrador grabado; `claude` llama a la IA y cuesta dinero.
  MENU_EXTRACTOR: Env.schema.enum(['claude', 'fake'] as const),
  ANTHROPIC_API_KEY: Env.schema.secret.optionalWhen(() => process.env.MENU_EXTRACTOR !== 'claude'),

  // Carpeta de las cartas subidas. Una ruta relativa parte de la raíz del backend.
  UPLOADS_DIR: Env.schema.string.optional(),

  // Pantallas compiladas que entrega este servidor. Solo en producción: en desarrollo están en Vite.
  WEB_DIR: Env.schema.string.optional(),
})
