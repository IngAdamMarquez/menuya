import env from '#start/env'
import { createOwner } from '#tests/support/owners'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { request } from 'node:http'
import { setTimeout } from 'node:timers/promises'

/** MY-OPS-02 · en producción, el mismo servidor entrega las pantallas y la API. */

const PAGE = 'Página de prueba'

/** Pide la dirección tal cual: un cliente normal la arreglaría antes de enviarla. */
function getRaw(path: string): Promise<{ status?: number; body: string }> {
  return new Promise((resolve, reject) => {
    request({ host: env.get('HOST'), port: env.get('PORT'), path }, (response) => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => (body += chunk))
      response.on('end', () => resolve({ status: response.statusCode, body }))
    })
      .on('error', reject)
      .end()
  })
}

test.group('MY-OPS-02 · las pantallas', () => {
  test('{$self} abre la aplicación')
    .with(['/', '/entrar', '/panel/compartir', '/m/la-trattoria', '/m/la-trattoria?mesa=4'])
    .run(async ({ client }, path) => {
      const response = await client.get(path)

      response.assertStatus(200)
      response.assertHeader('content-type', 'text/html; charset=utf-8')
      response.assertTextIncludes(PAGE)
    })

  test('la página se pide siempre de nuevo, para que nadie se quede con una versión vieja', async ({
    client,
  }) => {
    const response = await client.get('/m/la-trattoria')

    response.assertStatus(200)
    response.assertHeader('cache-control', 'no-cache')
  })

  test('sus archivos se guardan un año: si cambian, cambian de nombre', async ({ client }) => {
    const response = await client.get('/assets/app-prueba.js')

    response.assertStatus(200)
    response.assertHeader('content-type', 'text/javascript; charset=utf-8')
    response.assertHeader('cache-control', 'public, max-age=31536000, immutable')
  })

  test('abrir una pantalla no deja cookies', async ({ client, assert }) => {
    const response = await client.get('/m/la-trattoria')

    response.assertStatus(200)
    assert.isUndefined(response.header('set-cookie'))
  })

  test('otra página no puede meter el panel dentro de un marco', async ({ client }) => {
    const response = await client.get('/panel')

    response.assertStatus(200)
    response.assertHeader('x-frame-options', 'DENY')
    response.assertHeader('x-content-type-options', 'nosniff')
  })
})

test.group('MY-OPS-02 · lo que no es una pantalla', () => {
  test('{$self} responde 404 y no la página')
    .with(['/api/v1/no-existe', '/api', '/assets/version-anterior.js', '/robots.txt'])
    .run(async ({ client }, path) => {
      const response = await client.get(path)

      response.assertStatus(404)
      response.assertBody({ code: 'not_found', message: 'No existe' })
    })

  test('{$self} no saca archivos de fuera de la carpeta')
    .with([
      '/../../bootstrap.ts',
      '/..%2f..%2fbootstrap.ts',
      '/%2e%2e/%2e%2e/bootstrap.ts',
      '/..%5c..%5cbootstrap.ts',
      '/assets/../../../bootstrap.ts',
      '/assets/..%2f..%2f..%2fbootstrap.ts',
    ])
    .run(async ({ assert }, path) => {
      const { status, body } = await getRaw(path)

      assert.notInclude(body, 'pluginAdonisJS')
      assert.isBelow(status ?? 500, 500)
    })
})

test.group('MY-OPS-02 · la base de datos se duerme', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('si corta las conexiones que estaban abiertas, el siguiente comensal ve el menú', async ({
    client,
    assert,
  }) => {
    const { restaurant } = await createOwner()
    const now = DateTime.now()
    await restaurant.merge({ publishedAt: now, slugLockedAt: now }).save()
    const openMenu = () => client.get('/api/v1/public/menus/la-trattoria')
    await Promise.all([openMenu(), openMenu(), openMenu()])

    const { rows } = await db.rawQuery(
      `select count(pg_terminate_backend(pid))::int as closed from pg_stat_activity
       where datname = current_database() and pid <> pg_backend_pid()`
    )
    assert.isAbove(rows[0].closed, 0)
    await setTimeout(100)

    for (const response of await Promise.all([openMenu(), openMenu(), openMenu()])) {
      response.assertStatus(200)
    }
  })
})
