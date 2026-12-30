import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'

test.group('Base de datos de los tests', () => {
  test('es un PostgreSQL 17 real y no es la base de desarrollo', async ({ assert }) => {
    const { rows } = await db.rawQuery(
      `select current_database() as base, current_setting('server_version_num')::int as version`
    )

    assert.equal(rows[0].base, 'menuya_test')
    assert.equal(Math.floor(rows[0].version / 10000), 17)
  })
})
