import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig } from '@adonisjs/lucid'
import pg from 'pg'

/**
 * PostgreSQL entrega los `bigint` como texto, porque pueden no caber en un número de JavaScript.
 * Los de MenuYa son ids y conteos, muy por debajo de ese límite (2^53), y la API los promete como enteros.
 */
pg.types.setTypeParser(pg.types.builtins.INT8, Number)

const dbConfig = defineConfig({
  connection: 'pg',

  connections: {
    pg: {
      client: 'pg',
      connection: {
        host: env.get('DB_HOST'),
        port: env.get('DB_PORT'),
        user: env.get('DB_USER'),
        password: env.get('DB_PASSWORD').release(),
        database: env.get('DB_DATABASE'),
        // Con `true` también comprueba que el certificado es de quien dice ser.
        ssl: env.get('DB_SSL', false),
      },
      // Sin conexiones de reserva: una base de datos gestionada las corta cuando se duerme.
      pool: { min: 0, max: 10 },
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
      schemaGeneration: {
        enabled: true,
        rulesPaths: ['./database/schema_rules.js'],
      },
      debug: app.inDev,
    },
  },
})

export default dbConfig
