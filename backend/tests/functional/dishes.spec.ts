import Dish from '#models/dish'
import { createCategory, createDish } from '#tests/support/menus'
import { createOwner } from '#tests/support/owners'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

const DISHES = '/api/v1/dishes'

const PRICES = [
  { title: 'vacío', priceCents: null, message: 'El precio es obligatorio' },
  { title: 'negativo', priceCents: -100, message: 'El precio no puede ser negativo' },
  { title: 'que no es un número', priceCents: 'abc', message: 'Escribe el precio con números' },
  { title: 'enviado como texto', priceCents: '3500', message: 'Escribe el precio con números' },
  { title: 'con fracciones de centavo', priceCents: 185.5 },
  { title: 'de un millón de pesos', priceCents: 100_000_000 },
]

test.group('MY-BE-04 · platillos', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('sin sesión no se puede hacer nada', async ({ client }) => {
    const category = await createCategory(await createOwner())
    const dish = await createDish(category)
    const url = `${DISHES}/${dish.id}`

    const responses = [
      await client.get(DISHES),
      await client
        .post(DISHES)
        .withCsrfToken()
        .json({ categoryId: category.id, name: 'Flan', priceCents: 1 }),
      await client.patch(url).withCsrfToken().json({ priceCents: 1 }),
      await client.delete(url).withCsrfToken(),
    ]

    responses.forEach((response) => response.assertStatus(401))
  })

  test('sin la cabecera CSRF no se cambia nada', async ({ client, assert }) => {
    const owner = await createOwner()
    const category = await createCategory(owner)
    const dish = await createDish(category)
    const url = `${DISHES}/${dish.id}`

    const responses = [
      await client
        .post(DISHES)
        .loginAs(owner)
        .json({ categoryId: category.id, name: 'Flan', priceCents: 1 }),
      await client.patch(url).loginAs(owner).json({ priceCents: 1 }),
      await client.delete(url).loginAs(owner),
    ]

    responses.forEach((response) => response.assertStatus(403))
    const dishes = await Dish.all()
    assert.deepEqual(
      dishes.map(({ priceCents }) => priceCents),
      [3500]
    )
  })

  test('los lista en el orden del menú, sin los de otro restaurante', async ({
    client,
    assert,
  }) => {
    const other = await createOwner({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    await createDish(await createCategory(other), { name: 'Ajeno' })
    const owner = await createOwner()
    const desserts = await createCategory(owner, 'Postres', 1)
    const drinks = await createCategory(owner, 'Bebidas', 0)
    await createDish(desserts, { name: 'Flan', position: 0 })
    await createDish(drinks, { name: 'Café', position: 1 })
    const water = await createDish(drinks, { description: 'Vaso de 500 ml', isAvailable: false })

    const response = await client.get(DISHES).loginAs(owner)

    response.assertStatus(200)
    const names = response.body().map(({ name }: { name: string }) => name)
    assert.deepEqual(names, ['Agua de jamaica', 'Café', 'Flan'])
    assert.deepEqual(response.body()[0], {
      id: water.id,
      categoryId: drinks.id,
      name: 'Agua de jamaica',
      description: 'Vaso de 500 ml',
      priceCents: 3500,
      isAvailable: false,
    })
  })

  test('crea un platillo disponible al final de su categoría', async ({ client, assert }) => {
    const owner = await createOwner()
    const category = await createCategory(owner)
    await createDish(category, { position: 4 })

    const response = await client.post(DISHES).loginAs(owner).withCsrfToken().json({
      categoryId: category.id,
      name: ' Café de olla ',
      description: 'Con piloncillo y canela',
      priceCents: 4000,
    })

    response.assertStatus(201)
    const created = await Dish.findByOrFail('name', 'Café de olla')
    response.assertBody({
      id: created.id,
      categoryId: category.id,
      name: 'Café de olla',
      description: 'Con piloncillo y canela',
      priceCents: 4000,
      isAvailable: true,
    })
    assert.equal(created.position, 5)
  })

  test('la descripción es opcional, y vacía equivale a no tenerla', async ({ client, assert }) => {
    const owner = await createOwner()
    const category = await createCategory(owner)
    const dish = { categoryId: category.id, name: 'Café', priceCents: 4000 }

    const without = await client.post(DISHES).loginAs(owner).withCsrfToken().json(dish)
    const empty = await client
      .post(DISHES)
      .loginAs(owner)
      .withCsrfToken()
      .json({ ...dish, description: ' ' })

    without.assertStatus(201)
    empty.assertStatus(201)
    assert.isNull(without.body().description)
    assert.isNull(empty.body().description)
  })

  test('no crea un platillo en una categoría de otro restaurante', async ({ client, assert }) => {
    const other = await createOwner({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    const foreign = await createCategory(other)
    const owner = await createOwner()

    const response = await client
      .post(DISHES)
      .loginAs(owner)
      .withCsrfToken()
      .json({ categoryId: foreign.id, name: 'Intruso', priceCents: 1000 })

    response.assertStatus(422)
    response.assertBodyContains({
      code: 'validation_failed',
      details: [{ field: 'categoryId', message: 'Elige una categoría de tu menú' }],
    })
    assert.lengthOf(await Dish.all(), 0)
  })

  test('cambia el nombre, la descripción y el precio', async ({ client, assert }) => {
    const owner = await createOwner()
    const dish = await createDish(await createCategory(owner))
    const changes = { name: 'Agua de limón', description: 'Con chía', priceCents: 3800 }

    const response = await client
      .patch(`${DISHES}/${dish.id}`)
      .loginAs(owner)
      .withCsrfToken()
      .json(changes)

    response.assertStatus(200)
    response.assertBodyContains({ id: dish.id, isAvailable: true, ...changes })
    await dish.refresh()
    assert.containSubset(dish.serialize(), changes)
  })

  test('marcarlo agotado, y volver a activarlo, no toca nada más', async ({ client }) => {
    const owner = await createOwner()
    const dish = await createDish(await createCategory(owner), { description: 'Bien fría' })

    for (const isAvailable of [false, true]) {
      const response = await client
        .patch(`${DISHES}/${dish.id}`)
        .loginAs(owner)
        .withCsrfToken()
        .json({ isAvailable })

      response.assertStatus(200)
      response.assertBodyContains({
        name: 'Agua de jamaica',
        description: 'Bien fría',
        priceCents: 3500,
        isAvailable,
      })
    }
  })

  test('rechaza un precio {title}, al crear y al editar')
    .with(PRICES)
    .run(async ({ client, assert }, { priceCents, message }) => {
      const owner = await createOwner()
      const category = await createCategory(owner)
      const dish = await createDish(category)

      const creation = await client
        .post(DISHES)
        .loginAs(owner)
        .withCsrfToken()
        .json({ categoryId: category.id, name: 'Café', priceCents })
      const edition = await client
        .patch(`${DISHES}/${dish.id}`)
        .loginAs(owner)
        .withCsrfToken()
        .json({ priceCents })

      for (const response of [creation, edition]) {
        response.assertStatus(422)
        response.assertBodyContains({
          code: 'validation_failed',
          details: [{ field: 'priceCents', ...(message && { message }) }],
        })
      }
      const dishes = await Dish.all()
      assert.deepEqual(
        dishes.map((saved) => saved.priceCents),
        [3500]
      )
    })

  test('acepta un precio de {$self} centavos')
    .with([0, 99_999_999])
    .run(async ({ client }, priceCents) => {
      const owner = await createOwner()
      const category = await createCategory(owner)

      const response = await client
        .post(DISHES)
        .loginAs(owner)
        .withCsrfToken()
        .json({ categoryId: category.id, name: 'Café', priceCents })

      response.assertStatus(201)
      response.assertBodyContains({ priceCents })
    })

  test('señala el campo {field} cuando no es válido')
    .with([
      { field: 'name', value: ' ', message: 'Escribe el nombre del platillo' },
      { field: 'name', value: null, message: 'Escribe el nombre del platillo' },
      { field: 'name', value: 'a'.repeat(121), message: 'Usa como máximo 120 caracteres' },
      { field: 'description', value: 'a'.repeat(501), message: 'Usa como máximo 500 caracteres' },
    ])
    .run(async ({ client }, { field, value, message }) => {
      const owner = await createOwner()
      const category = await createCategory(owner)
      const dish = await createDish(category)
      const valid = { categoryId: category.id, name: 'Café', priceCents: 4000 }

      const creation = await client
        .post(DISHES)
        .loginAs(owner)
        .withCsrfToken()
        .json({ ...valid, [field]: value })
      const edition = await client
        .patch(`${DISHES}/${dish.id}`)
        .loginAs(owner)
        .withCsrfToken()
        .json({ [field]: value })

      for (const response of [creation, edition]) {
        response.assertStatus(422)
        response.assertBodyContains({ details: [{ field, message }] })
      }
    })

  test('borra solo ese platillo', async ({ client, assert }) => {
    const owner = await createOwner()
    const category = await createCategory(owner)
    const dish = await createDish(category)
    await createDish(category, { name: 'Café', position: 1 })

    const response = await client.delete(`${DISHES}/${dish.id}`).loginAs(owner).withCsrfToken()

    response.assertStatus(204)
    const dishes = await Dish.all()
    assert.deepEqual(
      dishes.map(({ name }) => name),
      ['Café']
    )
  })

  test('el de otro restaurante es como si no existiera', async ({ client, assert }) => {
    const other = await createOwner({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    const foreign = await createDish(await createCategory(other))
    const owner = await createOwner()
    const url = `${DISHES}/${foreign.id}`

    const edition = await client
      .patch(url)
      .loginAs(owner)
      .withCsrfToken()
      .json({ isAvailable: false })
    const deletion = await client.delete(url).loginAs(owner).withCsrfToken()

    edition.assertStatus(404)
    deletion.assertStatus(404)
    assert.equal(edition.body().code, 'not_found')
    await foreign.refresh()
    assert.isTrue(foreign.isAvailable)
  })
})
