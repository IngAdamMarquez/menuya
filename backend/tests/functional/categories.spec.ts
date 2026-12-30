import Category from '#models/category'
import Dish from '#models/dish'
import { createCategory, createDish } from '#tests/support/menus'
import { createOwner } from '#tests/support/owners'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

const CATEGORIES = '/api/v1/categories'

test.group('MY-BE-04 · categorías', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('sin sesión no se puede hacer nada', async ({ client }) => {
    const category = await createCategory(await createOwner())
    const url = `${CATEGORIES}/${category.id}`

    const responses = [
      await client.get(CATEGORIES),
      await client.post(CATEGORIES).withCsrfToken().json({ name: 'Postres' }),
      await client.patch(url).withCsrfToken().json({ name: 'Postres' }),
      await client.delete(url).withCsrfToken(),
    ]

    responses.forEach((response) => response.assertStatus(401))
  })

  test('sin la cabecera CSRF no se cambia nada', async ({ client, assert }) => {
    const owner = await createOwner()
    const category = await createCategory(owner)
    const url = `${CATEGORIES}/${category.id}`

    const responses = [
      await client.post(CATEGORIES).loginAs(owner).json({ name: 'Postres' }),
      await client.patch(url).loginAs(owner).json({ name: 'Postres' }),
      await client.delete(url).loginAs(owner),
    ]

    responses.forEach((response) => response.assertStatus(403))
    const categories = await Category.all()
    assert.deepEqual(
      categories.map(({ name }) => name),
      ['Bebidas']
    )
  })

  test('las lista en el orden del menú, sin las de otro restaurante', async ({ client }) => {
    const other = await createOwner({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    await createCategory(other, 'Ajena')
    const owner = await createOwner()
    const desserts = await createCategory(owner, 'Postres', 1)
    const starters = await createCategory(owner, 'Entradas', 0)

    const response = await client.get(CATEGORIES).loginAs(owner)

    response.assertStatus(200)
    response.assertBody([
      { id: starters.id, name: 'Entradas' },
      { id: desserts.id, name: 'Postres' },
    ])
  })

  test('crea una categoría al final del menú y le quita los espacios sobrantes', async ({
    client,
    assert,
  }) => {
    const owner = await createOwner()
    await createCategory(owner, 'Entradas', 4)

    const response = await client
      .post(CATEGORIES)
      .loginAs(owner)
      .withCsrfToken()
      .json({ name: '  Postres ' })

    response.assertStatus(201)
    const created = await Category.findByOrFail('name', 'Postres')
    response.assertBody({ id: created.id, name: 'Postres' })
    assert.equal(created.restaurantId, owner.restaurant.id)
    assert.equal(created.position, 5)
  })

  test('renombra una categoría', async ({ client, assert }) => {
    const owner = await createOwner()
    const category = await createCategory(owner)

    const response = await client
      .patch(`${CATEGORIES}/${category.id}`)
      .loginAs(owner)
      .withCsrfToken()
      .json({ name: 'Bebidas frías' })

    response.assertStatus(200)
    response.assertBody({ id: category.id, name: 'Bebidas frías' })
    await category.refresh()
    assert.equal(category.name, 'Bebidas frías')
  })

  test('puede cambiar solo las mayúsculas de su propio nombre', async ({ client }) => {
    const owner = await createOwner()
    const category = await createCategory(owner, 'bebidas')

    const response = await client
      .patch(`${CATEGORIES}/${category.id}`)
      .loginAs(owner)
      .withCsrfToken()
      .json({ name: 'BEBIDAS' })

    response.assertStatus(200)
  })

  test('rechaza una repetida, al crearla o al renombrar otra', async ({ client, assert }) => {
    const owner = await createOwner()
    await createCategory(owner, 'Bebidas')
    const desserts = await createCategory(owner, 'Postres', 1)
    const details = [{ field: 'name', message: 'Ya tienes una categoría con ese nombre' }]

    const creation = await client
      .post(CATEGORIES)
      .loginAs(owner)
      .withCsrfToken()
      .json({ name: 'bebidas' })
    const renaming = await client
      .patch(`${CATEGORIES}/${desserts.id}`)
      .loginAs(owner)
      .withCsrfToken()
      .json({ name: 'BEBIDAS ' })

    creation.assertStatus(422)
    creation.assertBodyContains({ code: 'validation_failed', details })
    renaming.assertStatus(422)
    renaming.assertBodyContains({ code: 'validation_failed', details })
    assert.lengthOf(await Category.all(), 2)
  })

  test('no acepta {title}')
    .with([
      { title: 'un nombre vacío', name: '  ', message: 'Escribe el nombre de la categoría' },
      { title: 'que falte el nombre', name: null, message: 'Escribe el nombre de la categoría' },
      {
        title: 'más de 60 caracteres',
        name: 'a'.repeat(61),
        message: 'Usa como máximo 60 caracteres',
      },
    ])
    .run(async ({ client }, { name, message }) => {
      const owner = await createOwner()
      const category = await createCategory(owner)
      const requests = [client.post(CATEGORIES), client.patch(`${CATEGORIES}/${category.id}`)]

      for (const request of requests) {
        const response = await request.loginAs(owner).withCsrfToken().json({ name })

        response.assertStatus(422)
        response.assertBodyContains({
          code: 'validation_failed',
          details: [{ field: 'name', message }],
        })
      }
    })

  test('al borrarla se van sus platillos, y los de otras se quedan', async ({ client, assert }) => {
    const owner = await createOwner()
    const drinks = await createCategory(owner)
    const desserts = await createCategory(owner, 'Postres', 1)
    await createDish(drinks)
    await createDish(desserts, { name: 'Flan' })

    const response = await client
      .delete(`${CATEGORIES}/${drinks.id}`)
      .loginAs(owner)
      .withCsrfToken()

    response.assertStatus(204)
    const dishes = await Dish.all()
    assert.deepEqual(
      dishes.map(({ name }) => name),
      ['Flan']
    )
  })

  test('la de otro restaurante es como si no existiera', async ({ client, assert }) => {
    const other = await createOwner({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    const foreign = await createCategory(other, 'Ajena')
    const owner = await createOwner()
    const url = `${CATEGORIES}/${foreign.id}`

    const renaming = await client.patch(url).loginAs(owner).withCsrfToken().json({ name: 'Mía' })
    const deletion = await client.delete(url).loginAs(owner).withCsrfToken()

    renaming.assertStatus(404)
    deletion.assertStatus(404)
    assert.equal(renaming.body().code, 'not_found')
    await foreign.refresh()
    assert.equal(foreign.name, 'Ajena')
  })

  test('ignora un restaurante en el cuerpo: la crea en el de la sesión', async ({
    client,
    assert,
  }) => {
    const other = await createOwner({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    const owner = await createOwner()

    const response = await client
      .post(CATEGORIES)
      .loginAs(owner)
      .withCsrfToken()
      .json({ name: 'Postres', restaurantId: other.restaurant.id })

    response.assertStatus(201)
    const created = await Category.findByOrFail('name', 'Postres')
    assert.equal(created.restaurantId, owner.restaurant.id)
  })

  test('responde 404 al id "{$self}"')
    .with(['999', 'abc', '99999999999999999999'])
    .run(async ({ client }, id) => {
      const owner = await createOwner()

      const response = await client.delete(`${CATEGORIES}/${id}`).loginAs(owner).withCsrfToken()

      response.assertStatus(404)
    })
})
