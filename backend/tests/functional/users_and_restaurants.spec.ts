import {
  CHECK_VIOLATION,
  NOT_NULL_VIOLATION,
  UNIQUE_VIOLATION,
  pgErrorCode,
} from '#tests/support/pg_errors'
import db from '@adonisjs/lucid/services/db'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

/**
 * MY-DB-01 · Tablas `users` y `restaurants` (readme, sección 3.2).
 * Las reglas se comprueban contra PostgreSQL, no contra la aplicación: aunque un día el código
 * se equivoque, la base no debe aceptar datos imposibles.
 */

async function insertUser(overrides: Record<string, unknown> = {}): Promise<number> {
  const [row] = await db
    .table('users')
    .insert({
      email: 'ana@ejemplo.test',
      password: 'hash-de-prueba',
      full_name: 'Ana Prueba',
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    })
    .returning('id')
  return Number(row.id)
}

function insertRestaurant(ownerId: number, overrides: Record<string, unknown> = {}) {
  return db
    .table('restaurants')
    .insert({
      owner_id: ownerId,
      name: 'La Trattoria',
      slug: 'la-trattoria',
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    })
    .returning('*')
}

test.group('MY-DB-01 · users', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('no admite dos cuentas con el mismo correo', async ({ assert }) => {
    await insertUser()

    assert.equal(await pgErrorCode(insertUser()), UNIQUE_VIOLATION)
  })

  test('exige {$self}')
    .with(['email', 'password', 'full_name'])
    .run(async ({ assert }, column) => {
      assert.equal(await pgErrorCode(insertUser({ [column]: null })), NOT_NULL_VIOLATION)
    })

  test('el modelo guarda el correo en minúsculas y la contraseña como hash', async ({ assert }) => {
    const { default: User } = await import('#models/user')

    const user = await User.create({
      email: '  Ana@Ejemplo.TEST ',
      password: 'una-clave-de-prueba',
      fullName: 'Ana Prueba',
    })

    const row = await db.from('users').where('id', user.id).firstOrFail()
    assert.equal(row.email, 'ana@ejemplo.test')
    assert.match(row.password, /^\$scrypt\$/)
    assert.notProperty(user.serialize(), 'password')
  })
})

test.group('MY-DB-01 · restaurants', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('nace sin publicar, con el color de MenuYa y en pesos', async ({ assert }) => {
    const [restaurant] = await insertRestaurant(await insertUser())

    assert.equal(restaurant.primary_color, '#FF6B35')
    assert.equal(restaurant.currency, 'MXN')
    assert.isNull(restaurant.tagline)
    assert.isNull(restaurant.published_at)
    assert.isNull(restaurant.slug_locked_at)
  })

  test('un dueño no puede tener dos restaurantes', async ({ assert }) => {
    const ownerId = await insertUser()
    await insertRestaurant(ownerId)

    const second = insertRestaurant(ownerId, { slug: 'otra-direccion' })

    assert.equal(await pgErrorCode(second), UNIQUE_VIOLATION)
  })

  test('dos restaurantes no pueden compartir slug', async ({ assert }) => {
    await insertRestaurant(await insertUser())
    const otherOwnerId = await insertUser({ email: 'beto@ejemplo.test' })

    assert.equal(await pgErrorCode(insertRestaurant(otherOwnerId)), UNIQUE_VIOLATION)
  })

  test('acepta el slug "{$self}"')
    .with(['abc', 'la-trattoria-2', 'a'.repeat(60)])
    .run(async ({ assert }, slug) => {
      const ownerId = await insertUser()

      assert.isNull(await pgErrorCode(insertRestaurant(ownerId, { slug })))
    })

  test('rechaza el slug "{$self}"')
    .with(['ab', 'La-Trattoria', 'la trattoria', 'café', '-inicio', 'final-', 'doble--guion'])
    .run(async ({ assert }, slug) => {
      const ownerId = await insertUser()

      assert.equal(await pgErrorCode(insertRestaurant(ownerId, { slug })), CHECK_VIOLATION)
    })

  test('rechaza un slug de más de 60 caracteres', async ({ assert }) => {
    const ownerId = await insertUser()

    assert.isNotNull(await pgErrorCode(insertRestaurant(ownerId, { slug: 'a'.repeat(61) })))
    assert.lengthOf(await db.from('restaurants'), 0)
  })

  test('rechaza el color "{$self}"')
    .with(['naranja', '#FFF', 'FF6B355', '#GG6B35'])
    .run(async ({ assert }, color) => {
      const ownerId = await insertUser()

      const insertion = insertRestaurant(ownerId, { primary_color: color })

      assert.equal(await pgErrorCode(insertion), CHECK_VIOLATION)
    })

  test('al borrar la cuenta se borra su restaurante', async ({ assert }) => {
    const ownerId = await insertUser()
    await insertRestaurant(ownerId)

    await db.from('users').where('id', ownerId).delete()

    assert.lengthOf(await db.from('restaurants'), 0)
  })

  test('los modelos enlazan al dueño con su restaurante', async ({ assert }) => {
    const { default: User } = await import('#models/user')
    const ownerId = await insertUser()
    await insertRestaurant(ownerId)

    const user = await User.query().where('id', ownerId).preload('restaurant').firstOrFail()
    await user.restaurant.load('owner')

    assert.equal(user.restaurant.slug, 'la-trattoria')
    assert.equal(user.restaurant.owner.email, 'ana@ejemplo.test')
  })

  test('los id llegan como números, como promete la API', async ({ assert }) => {
    const { default: User } = await import('#models/user')
    await insertRestaurant(await insertUser())

    const user = await User.query().preload('restaurant').firstOrFail()

    assert.isNumber(user.id)
    assert.isNumber(user.restaurant.id)
    assert.strictEqual(user.restaurant.ownerId, user.id)
  })
})
