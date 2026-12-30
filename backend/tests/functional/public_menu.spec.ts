import type User from '#models/user'
import { draft } from '#tests/support/drafts'
import { waitUntilBlocked } from '#tests/support/locks'
import { insertImport } from '#tests/support/menu_imports'
import { createCategory, createDish } from '#tests/support/menus'
import { createOwner } from '#tests/support/owners'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

/** MY-BE-06 · el menú que ve el comensal (HU5). */

const menuUrl = (slug: string) => `/api/v1/public/menus/${slug}`
const openMenu = (client: ApiClient, slug = 'la-trattoria') => client.get(menuUrl(slug))

/** Lo mismo para una dirección inventada que para un menú sin publicar: no se da ninguna pista. */
const NOT_FOUND = { code: 'not_found', message: 'No existe' }

const otherOwner = { email: 'otra@ejemplo.test', name: 'El Ajeno', slug: 'ajeno' }

async function createPublishedOwner(overrides: Parameters<typeof createOwner>[0] = {}) {
  const owner = await createOwner(overrides)
  const now = DateTime.now()
  await owner.restaurant.merge({ publishedAt: now, slugLockedAt: now }).save()
  return owner
}

const namesIn = (body: { categories: { name: string; dishes: { name: string }[] }[] }) =>
  body.categories.map(({ name, dishes }) => [name, dishes.map((dish) => dish.name)])

test.group('MY-BE-06 · el menú publicado', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('enseña el restaurante y sus platillos, y nada más', async ({ client }) => {
    const owner = await createPublishedOwner()
    await owner.restaurant.merge({ tagline: 'Cocina italiana', primaryColor: '#1a73e8' }).save()
    const pastas = await createCategory(owner, 'Pastas')
    await createDish(pastas, {
      name: 'Carbonara Clásica',
      description: 'Spaghetti con panceta, yema y parmesano',
      priceCents: 18550,
    })
    await createDish(pastas, { name: 'Arrabiata Picante', isAvailable: false, position: 1 })

    const response = await openMenu(client)

    response.assertStatus(200)
    // Compara la respuesta entera: ni correo, ni nombre del dueño, ni identificadores.
    response.assertBody({
      name: 'La Trattoria',
      tagline: 'Cocina italiana',
      primaryColor: '#1a73e8',
      currency: 'MXN',
      categories: [
        {
          name: 'Pastas',
          dishes: [
            {
              name: 'Carbonara Clásica',
              description: 'Spaghetti con panceta, yema y parmesano',
              priceCents: 18550,
              isAvailable: true,
            },
            {
              name: 'Arrabiata Picante',
              description: null,
              priceCents: 3500,
              isAvailable: false,
            },
          ],
        },
      ],
    })
  })

  test('respeta el orden del dueño, no el de creación', async ({ client, assert }) => {
    const owner = await createPublishedOwner()
    const desserts = await createCategory(owner, 'Postres', 1)
    const starters = await createCategory(owner, 'Entradas', 0)
    await createDish(desserts, { name: 'Flan', position: 1 })
    await createDish(desserts, { name: 'Arroz con leche', position: 0 })
    await createDish(starters, { name: 'Sopa del día' })

    const response = await openMenu(client)

    assert.deepEqual(namesIn(response.body()), [
      ['Entradas', ['Sopa del día']],
      ['Postres', ['Arroz con leche', 'Flan']],
    ])
  })

  test('no mezcla platillos de otro restaurante', async ({ client, assert }) => {
    const owner = await createPublishedOwner()
    await createDish(await createCategory(owner), { name: 'Agua de jamaica' })
    const other = await createPublishedOwner(otherOwner)
    await createDish(await createCategory(other), { name: 'Platillo ajeno' })

    const response = await openMenu(client)

    assert.deepEqual(namesIn(response.body()), [['Bebidas', ['Agua de jamaica']]])
  })

  test('no enseña las categorías que aún no tienen platillos', async ({ client, assert }) => {
    const owner = await createPublishedOwner()
    await createCategory(owner, 'Postres', 0)
    await createDish(await createCategory(owner, 'Bebidas', 1))

    const response = await openMenu(client)

    assert.deepEqual(namesIn(response.body()), [['Bebidas', ['Agua de jamaica']]])
  })

  test('un menú publicado que se quedó vacío sigue abriendo', async ({ client }) => {
    await createPublishedOwner()

    const response = await openMenu(client)

    response.assertStatus(200)
    response.assertBodyContains({ name: 'La Trattoria', categories: [] })
  })

  test('un borrador sin confirmar no se ve', async ({ client, assert }) => {
    const owner = await createPublishedOwner()
    await createDish(await createCategory(owner))
    await insertImport(owner.restaurant.id, { status: 'ready', draft })

    const response = await openMenu(client)

    assert.deepEqual(namesIn(response.body()), [['Bebidas', ['Agua de jamaica']]])
  })
})

test.group('MY-BE-06 · menú no disponible', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('{title} responde 404')
    .with([
      { title: 'una dirección que no existe', slug: 'no-existe' },
      { title: 'una dirección con otra forma', slug: 'La_Trattoria!' },
      { title: 'una dirección larguísima', slug: 'a'.repeat(300) },
      { title: 'un carácter que la base no admite', slug: '%00' },
    ])
    .run(async ({ client }, { slug }) => {
      await createPublishedOwner()

      const response = await openMenu(client, slug)

      response.assertStatus(404)
      response.assertBody(NOT_FOUND)
    })

  test('sin publicar no se ve, ni siquiera con la sesión del dueño', async ({ client }) => {
    const owner = await createOwner()
    await createDish(await createCategory(owner))

    const response = await openMenu(client).loginAs(owner)

    response.assertStatus(404)
    response.assertBody(NOT_FOUND)
  })

  test('la misma liga se apaga al retirar el menú y vuelve al publicarlo otra vez', async ({
    client,
  }) => {
    const owner = await createOwner()
    await createDish(await createCategory(owner))
    const change = (action: 'publish' | 'unpublish') =>
      client.post(`/api/v1/restaurant/${action}`).loginAs(owner).withCsrfToken()

    await change('publish')
    const published = await openMenu(client)
    await change('unpublish')
    const withdrawn = await openMenu(client)
    await change('publish')
    const again = await openMenu(client)

    published.assertStatus(200)
    withdrawn.assertStatus(404)
    withdrawn.assertBody(NOT_FOUND)
    again.assertStatus(200)
    again.assertBody(published.body())
  })
})

test.group('MY-BE-06 · la visita del comensal', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('no deja ninguna cookie, ni con el menú abierto ni si no existe', async ({
    client,
    assert,
  }) => {
    await createPublishedOwner()

    const found = await openMenu(client)
    const missing = await openMenu(client, 'no-existe')

    found.assertStatus(200)
    missing.assertStatus(404)
    assert.isUndefined(found.header('set-cookie'))
    assert.isUndefined(missing.header('set-cookie'))
  })

  test('un cambio de precio o un «agotado» se ve en la siguiente carga', async ({
    client,
    assert,
  }) => {
    const owner = await createPublishedOwner()
    const dish = await createDish(await createCategory(owner), { priceCents: 3500 })
    const before = await openMenu(client)

    await changeDish(client, owner, dish.id, { priceCents: 4000, isAvailable: false })
    const after = await openMenu(client)

    // Sin esto, el celular o un intermediario podrían guardarse el menú viejo.
    assert.equal(before.header('cache-control'), 'no-store')
    assert.containSubset(before.body().categories[0].dishes[0], { priceCents: 3500 })
    assert.containSubset(after.body().categories[0].dishes[0], {
      priceCents: 4000,
      isAvailable: false,
    })
  })

  test('si el dueño sustituye el menú en ese instante, se ve uno entero, no uno vacío', async ({
    client,
    assert,
  }) => {
    const owner = await createPublishedOwner()
    const old = await createCategory(owner, 'Bebidas')
    await createDish(old, { name: 'Agua de jamaica' })
    // Detiene la visita entre leer las categorías y leer sus platillos.
    const replacement = await db.transaction()
    await replacement.rawQuery('lock table dishes in access exclusive mode')
    await old.useTransaction(replacement).delete()

    const visit = openMenu(client).then((response) => response)
    await waitUntilBlocked()
    await replacement.commit()
    const response = await visit

    assert.deepEqual(namesIn(response.body()), [['Bebidas', ['Agua de jamaica']]])
  })
})

function changeDish(client: ApiClient, owner: User, id: number, changes: object) {
  return client.patch(`/api/v1/dishes/${id}`).loginAs(owner).withCsrfToken().json(changes)
}
