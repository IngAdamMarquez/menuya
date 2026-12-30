import { createOwner } from '#tests/support/owners'
import {
  CHECK_VIOLATION,
  FOREIGN_KEY_VIOLATION,
  INVALID_NUMBER,
  NOT_NULL_VIOLATION,
  UNIQUE_VIOLATION,
  VALUE_TOO_LONG,
  pgErrorCode,
} from '#tests/support/pg_errors'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'

/**
 * MY-DB-03 · Tablas `categories` y `dishes` (readme, sección 3.2).
 * Como en MY-DB-01, las reglas se le exigen a PostgreSQL y no a la aplicación.
 */

async function insertRestaurant(slug = 'la-trattoria'): Promise<number> {
  const owner = await createOwner({ email: `${slug}@ejemplo.test`, slug })
  return owner.restaurant.id
}

async function insertCategory(
  restaurantId: number,
  overrides: Record<string, unknown> = {}
): Promise<number> {
  const [row] = await db
    .table('categories')
    .insert({
      restaurant_id: restaurantId,
      name: 'Bebidas',
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    })
    .returning('id')
  return Number(row.id)
}

function insertDish(categoryId: number, overrides: Record<string, unknown> = {}) {
  return db
    .table('dishes')
    .insert({
      category_id: categoryId,
      name: 'Agua de jamaica',
      price_cents: 3500,
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    })
    .returning('*')
}

test.group('MY-DB-03 · categories', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('"{$self}" es la misma categoría que "Jalapeños Únicos"')
    .with(['Jalapeños Únicos', 'jalapeños únicos', 'JALAPEÑOS ÚNICOS', '  Jalapeños Únicos '])
    .run(async ({ assert }, name) => {
      const restaurantId = await insertRestaurant()
      await insertCategory(restaurantId, { name: 'Jalapeños Únicos' })

      assert.equal(await pgErrorCode(insertCategory(restaurantId, { name })), UNIQUE_VIOLATION)
    })

  test('dos restaurantes pueden tener la misma categoría', async ({ assert }) => {
    await insertCategory(await insertRestaurant())
    const otherRestaurantId = await insertRestaurant('otro-lugar')

    assert.isNull(await pgErrorCode(insertCategory(otherRestaurantId)))
  })

  test('exige {$self}')
    .with(['restaurant_id', 'name', 'position'])
    .run(async ({ assert }, column) => {
      const restaurantId = await insertRestaurant()

      const insertion = insertCategory(restaurantId, { [column]: null })

      assert.equal(await pgErrorCode(insertion), NOT_NULL_VIOLATION)
    })

  test('el nombre admite 60 caracteres y no más', async ({ assert }) => {
    const restaurantId = await insertRestaurant()

    assert.isNull(await pgErrorCode(insertCategory(restaurantId, { name: 'a'.repeat(60) })))
    assert.equal(
      await pgErrorCode(insertCategory(restaurantId, { name: 'b'.repeat(61) })),
      VALUE_TOO_LONG
    )
  })

  test('no admite una categoría de un restaurante que no existe', async ({ assert }) => {
    assert.equal(await pgErrorCode(insertCategory(999)), FOREIGN_KEY_VIOLATION)
  })
})

test.group('MY-DB-03 · dishes', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('nace disponible, sin descripción y en la primera posición', async ({ assert }) => {
    const [dish] = await insertDish(await insertCategory(await insertRestaurant()))

    assert.isTrue(dish.is_available)
    assert.isNull(dish.description)
    assert.equal(dish.position, 0)
  })

  test('exige {$self}')
    .with(['category_id', 'name', 'price_cents', 'is_available', 'position'])
    .run(async ({ assert }, column) => {
      const categoryId = await insertCategory(await insertRestaurant())

      const insertion = insertDish(categoryId, { [column]: null })

      assert.equal(await pgErrorCode(insertion), NOT_NULL_VIOLATION)
    })

  test('admite un precio de cero, pero no uno negativo', async ({ assert }) => {
    const categoryId = await insertCategory(await insertRestaurant())

    assert.isNull(await pgErrorCode(insertDish(categoryId, { price_cents: 0 })))
    assert.equal(await pgErrorCode(insertDish(categoryId, { price_cents: -1 })), CHECK_VIOLATION)
  })

  test('el precio va en centavos enteros: no admite decimales', async ({ assert }) => {
    const categoryId = await insertCategory(await insertRestaurant())

    assert.equal(await pgErrorCode(insertDish(categoryId, { price_cents: 185.5 })), INVALID_NUMBER)
  })

  test('{column} admite {max} caracteres y no más')
    .with([
      { column: 'name', max: 120 },
      { column: 'description', max: 500 },
    ])
    .run(async ({ assert }, { column, max }) => {
      const categoryId = await insertCategory(await insertRestaurant())

      assert.isNull(await pgErrorCode(insertDish(categoryId, { [column]: 'a'.repeat(max) })))
      assert.equal(
        await pgErrorCode(insertDish(categoryId, { [column]: 'a'.repeat(max + 1) })),
        VALUE_TOO_LONG
      )
    })

  test('dos platillos de la misma categoría pueden llamarse igual', async ({ assert }) => {
    const categoryId = await insertCategory(await insertRestaurant())
    await insertDish(categoryId)

    assert.isNull(await pgErrorCode(insertDish(categoryId)))
  })

  test('no admite un platillo de una categoría que no existe', async ({ assert }) => {
    assert.equal(await pgErrorCode(insertDish(999)), FOREIGN_KEY_VIOLATION)
  })

  test('al borrar una categoría se borran sus platillos y ninguno más', async ({ assert }) => {
    const restaurantId = await insertRestaurant()
    const drinksId = await insertCategory(restaurantId)
    const dessertsId = await insertCategory(restaurantId, { name: 'Postres' })
    await insertDish(drinksId)
    await insertDish(dessertsId, { name: 'Flan' })

    await db.from('categories').where('id', drinksId).delete()

    const names = await db.from('dishes').select('name')
    assert.deepEqual(names, [{ name: 'Flan' }])
  })

  test('al borrar la cuenta se borra su menú entero', async ({ assert }) => {
    await insertDish(await insertCategory(await insertRestaurant()))

    await db.from('users').delete()

    assert.lengthOf(await db.from('categories'), 0)
    assert.lengthOf(await db.from('dishes'), 0)
  })
})

test.group('MY-DB-03 · modelos', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('enlazan restaurante, categorías y platillos en los dos sentidos', async ({ assert }) => {
    const { default: Restaurant } = await import('#models/restaurant')
    const { default: Dish } = await import('#models/dish')
    await insertDish(await insertCategory(await insertRestaurant()))

    const restaurant = await Restaurant.query()
      .preload('categories', (categories) => categories.preload('dishes'))
      .firstOrFail()
    const dish = await Dish.query()
      .preload('category', (category) => category.preload('restaurant'))
      .firstOrFail()

    assert.equal(restaurant.categories[0].dishes[0].name, 'Agua de jamaica')
    assert.equal(dish.category.restaurant.slug, 'la-trattoria')
  })

  test('el precio y los id llegan como números', async ({ assert }) => {
    const { default: Dish } = await import('#models/dish')
    const categoryId = await insertCategory(await insertRestaurant())
    await insertDish(categoryId)

    const dish = await Dish.query().firstOrFail()

    assert.strictEqual(dish.priceCents, 3500)
    assert.strictEqual(dish.categoryId, categoryId)
    assert.isNumber(dish.id)
  })
})
