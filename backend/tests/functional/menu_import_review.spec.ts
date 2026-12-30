import Category from '#models/category'
import MenuImport from '#models/menu_import'
import type User from '#models/user'
import { draft } from '#tests/support/drafts'
import { insertDraft } from '#tests/support/menu_imports'
import { createCategory, createDish } from '#tests/support/menus'
import { createOwner } from '#tests/support/owners'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { existsSync } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'

/** MY-BE-03 · recuperar, confirmar y descartar un borrador (readme, secciones 4 y 6). */

const importUrl = (id: number) => `/api/v1/menu-imports/${id}`
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000)

const carbonara = {
  name: 'Carbonara Clásica',
  description: 'Spaghetti con panceta, yema y parmesano',
  priceCents: 18500,
}
const arrabiata = { name: 'Arrabiata Picante', description: null, priceCents: 17000 }
const flan = { name: 'Flan de la casa', description: null, priceCents: 6500 }

/** El borrador de ejemplo, ya con el precio que faltaba. */
const reviewed = { categories: [{ name: 'Pastas', dishes: [carbonara, arrabiata] }] }

function confirm(client: ApiClient, owner: User, id: number, menu: object = reviewed) {
  return client
    .post(`${importUrl(id)}/confirm`)
    .loginAs(owner)
    .withCsrfToken()
    .json(menu)
}

function discard(client: ApiClient, owner: User, id: number) {
  return client
    .post(`${importUrl(id)}/discard`)
    .loginAs(owner)
    .withCsrfToken()
}

/** El menú guardado, con la forma en que se confirma. */
async function menuOf(owner: User) {
  const categories = await Category.query()
    .where('restaurantId', owner.restaurant.id)
    .orderBy('position')
    .preload('dishes', (dishes) => dishes.orderBy('position'))
  return categories.map((category) => ({
    name: category.name,
    dishes: category.dishes.map(({ name, description, priceCents }) => ({
      name,
      description,
      priceCents,
    })),
  }))
}

const OLD_MENU = [
  { name: 'Bebidas', dishes: [{ name: 'Agua de jamaica', description: null, priceCents: 3500 }] },
]

async function createOwnerWithMenu(overrides: Parameters<typeof createOwner>[0] = {}) {
  const owner = await createOwner(overrides)
  await createDish(await createCategory(owner))
  return owner
}

const otherOwner = { email: 'otra@ejemplo.test', slug: 'ajeno' }

test.group('MY-BE-03 · quién puede tocar un borrador', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('sin sesión no se puede hacer nada', async ({ client, assert }) => {
    const { id } = await insertDraft(await createOwner())

    const responses = [
      await client.get(importUrl(id)),
      await client
        .post(`${importUrl(id)}/confirm`)
        .withCsrfToken()
        .json(reviewed),
      await client.post(`${importUrl(id)}/discard`).withCsrfToken(),
    ]

    responses.forEach((response) => response.assertStatus(401))
    const saved = await MenuImport.findOrFail(id)
    assert.equal(saved.status, 'ready')
  })

  test('sin la cabecera CSRF no se confirma ni se descarta', async ({ client, assert }) => {
    const owner = await createOwner()
    const { id } = await insertDraft(owner)

    const responses = [
      await client
        .post(`${importUrl(id)}/confirm`)
        .loginAs(owner)
        .json(reviewed),
      await client.post(`${importUrl(id)}/discard`).loginAs(owner),
    ]

    responses.forEach((response) => response.assertStatus(403))
    const saved = await MenuImport.findOrFail(id)
    assert.equal(saved.status, 'ready')
  })

  test('el de otro restaurante es como si no existiera', async ({ client, assert }) => {
    const other = await createOwnerWithMenu(otherOwner)
    const { id, paths } = await insertDraft(other)
    const owner = await createOwner()

    const responses = [
      await client.get(importUrl(id)).loginAs(owner),
      await confirm(client, owner, id),
      await discard(client, owner, id),
      await client.get(importUrl(id + 1)).loginAs(owner),
    ]

    for (const response of responses) {
      response.assertStatus(404)
      response.assertBody({ code: 'not_found', message: 'No existe' })
    }
    assert.isEmpty(await menuOf(owner))
    assert.deepEqual(await menuOf(other), OLD_MENU)
    for (const path of paths) assert.isTrue(existsSync(path))
    // Su dueño sí lo ve: el 404 es por de quién es, no porque falte la ruta.
    const own = await client.get(importUrl(id)).loginAs(other)
    own.assertStatus(200)
  })
})

test.group('MY-BE-03 · recuperar el borrador', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('al recargar la página, el borrador sigue ahí', async ({ client }) => {
    const owner = await createOwner()
    const { id } = await insertDraft(owner)

    const response = await client.get(importUrl(id)).loginAs(owner)

    response.assertStatus(200)
    response.assertBody({ id, status: 'ready', draft, reviewCount: 1 })
  })

  test('a los 4 minutos la IA aún puede estar leyendo', async ({ client, assert }) => {
    const owner = await createOwner()
    const { id, paths } = await insertDraft(owner, {
      status: 'processing',
      draft: null,
      created_at: minutesAgo(4),
    })

    const response = await client.get(importUrl(id)).loginAs(owner)

    response.assertStatus(200)
    response.assertBody({ id, status: 'processing', draft: null, reviewCount: 0 })
    for (const path of paths) assert.isTrue(existsSync(path))
  })

  test('pasados 5 minutos se da por fallida y se borran sus fotos', async ({ client, assert }) => {
    const owner = await createOwner()
    const { id, paths } = await insertDraft(owner, {
      status: 'processing',
      draft: null,
      created_at: minutesAgo(6),
    })

    const response = await client.get(importUrl(id)).loginAs(owner)

    response.assertStatus(200)
    response.assertBody({ id, status: 'failed', draft: null, reviewCount: 0 })
    const saved = await MenuImport.query().where('id', id).preload('files').firstOrFail()
    assert.equal(saved.status, 'failed')
    assert.equal(saved.errorCode, 'timeout')
    assert.lengthOf(saved.files, 0)
    for (const path of paths) assert.isFalse(existsSync(path))
  })
})

test.group('MY-BE-03 · confirmar', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('sustituye el menú por lo que revisó el dueño', async ({ client, assert }) => {
    const other = await createOwnerWithMenu(otherOwner)
    const owner = await createOwnerWithMenu()
    const { id } = await insertDraft(owner)
    const menu = {
      categories: [
        { name: 'Pastas', dishes: [carbonara, arrabiata] },
        { name: 'Postres', dishes: [flan] },
      ],
    }

    const response = await confirm(client, owner, id, menu)

    response.assertStatus(200)
    response.assertBody({ categoriesCreated: 2, dishesCreated: 3 })
    assert.deepEqual(await menuOf(owner), menu.categories)
    assert.deepEqual(await menuOf(other), OLD_MENU)
    const saved = await MenuImport.findOrFail(id)
    assert.equal(saved.status, 'confirmed')
    assert.isNotNull(saved.confirmedAt)
  })

  test('los platillos nacen disponibles, en orden y con la carta de la que salieron', async ({
    client,
    assert,
  }) => {
    const owner = await createOwner()
    const { id } = await insertDraft(owner)

    await confirm(client, owner, id)

    const dishes = await db.from('dishes').orderBy('id')
    assert.deepEqual(
      dishes.map((dish) => [
        dish.name,
        dish.position,
        dish.is_available,
        Number(dish.menu_import_id),
      ]),
      [
        ['Carbonara Clásica', 0, true, id],
        ['Arrabiata Picante', 1, true, id],
      ]
    )
  })

  test('junta las categorías repetidas aunque se escriban distinto', async ({ client, assert }) => {
    const owner = await createOwner()
    const { id } = await insertDraft(owner)
    const dish = (name: string) => ({ name, description: null, priceCents: 4000 })

    const response = await confirm(client, owner, id, {
      categories: [
        { name: 'Cafés', dishes: [dish('Americano')] },
        { name: 'Postres', dishes: [flan] },
        { name: 'CAFÉS ', dishes: [dish('Capuchino'), dish('Moka')] },
      ],
    })

    response.assertStatus(200)
    response.assertBody({ categoriesCreated: 2, dishesCreated: 4 })
    assert.deepEqual(await menuOf(owner), [
      { name: 'Cafés', dishes: [dish('Americano'), dish('Capuchino'), dish('Moka')] },
      { name: 'Postres', dishes: [flan] },
    ])
  })

  test('borra las fotos, aunque alguna ya no estuviera', async ({ client, assert }) => {
    const owner = await createOwner()
    const { id, paths } = await insertDraft(owner)
    await rm(paths[0])

    const response = await confirm(client, owner, id)

    response.assertStatus(200)
    for (const path of paths) assert.isFalse(existsSync(path))
    assert.lengthOf(await db.from('menu_import_files'), 0)
  })

  test('si una foto no se puede borrar, el menú se confirma igual', async ({ client, assert }) => {
    const owner = await createOwner()
    const { id, paths } = await insertDraft(owner)
    // Una carpeta con su nombre: el sistema se niega a borrarla como si fuera un archivo.
    await rm(paths[0])
    await mkdir(paths[0])

    const response = await confirm(client, owner, id)

    response.assertStatus(200)
    assert.deepEqual(await menuOf(owner), reviewed.categories)
    assert.isFalse(existsSync(paths[1]))
    // Queda apuntada la que falta por borrar.
    const pending = await db.from('menu_import_files').select('position')
    assert.deepEqual(pending, [{ position: 0 }])
  })

  test('una carta larga entra completa y en orden', async ({ client, assert }) => {
    const owner = await createOwner()
    const { id } = await insertDraft(owner)
    const categories = Array.from({ length: 12 }, (_, category) => ({
      name: `Categoría ${category}`,
      dishes: Array.from({ length: 25 }, (__, dish) => ({
        name: `Platillo ${category}-${dish}`,
        description: 'á'.repeat(500),
        priceCents: 100 * dish,
      })),
    }))

    const response = await confirm(client, owner, id, { categories })

    response.assertStatus(200)
    response.assertBody({ categoriesCreated: 12, dishesCreated: 300 })
    assert.deepEqual(await menuOf(owner), categories)
  })

  test('no confirma {title}, y dice dónde está el error')
    .with([
      {
        title: 'un platillo sin precio',
        categories: [{ name: 'Pastas', dishes: [carbonara, { ...arrabiata, priceCents: null }] }],
        details: [
          { field: 'categories.0.dishes.1.priceCents', message: 'El precio es obligatorio' },
        ],
      },
      {
        title: 'dos precios mal en categorías distintas',
        categories: [
          { name: 'Pastas', dishes: [{ ...carbonara, priceCents: -100 }, arrabiata] },
          { name: 'Postres', dishes: [{ ...flan, priceCents: '65' }] },
        ],
        details: [
          { field: 'categories.0.dishes.0.priceCents', message: 'El precio no puede ser negativo' },
          { field: 'categories.1.dishes.0.priceCents', message: 'Escribe el precio con números' },
        ],
      },
      {
        title: 'un platillo sin nombre',
        categories: [{ name: 'Pastas', dishes: [{ ...carbonara, name: ' ' }] }],
        details: [
          { field: 'categories.0.dishes.0.name', message: 'Escribe el nombre del platillo' },
        ],
      },
      {
        title: 'una descripción demasiado larga',
        categories: [{ name: 'Pastas', dishes: [{ ...carbonara, description: 'a'.repeat(501) }] }],
        details: [
          {
            field: 'categories.0.dishes.0.description',
            message: 'Usa como máximo 500 caracteres',
          },
        ],
      },
      {
        title: 'una categoría sin nombre',
        categories: [{ name: ' ', dishes: [flan] }],
        details: [{ field: 'categories.0.name', message: 'Escribe el nombre de la categoría' }],
      },
      {
        title: 'una categoría sin platillos',
        categories: [
          { name: 'Pastas', dishes: [carbonara] },
          { name: 'Postres', dishes: [] },
        ],
        details: [
          {
            field: 'categories.1.dishes',
            message: 'Agrega un platillo a esta categoría o quítala',
          },
        ],
      },
      {
        title: 'un menú vacío',
        categories: [],
        details: [{ field: 'categories', message: 'Tu menú necesita al menos un platillo' }],
      },
      {
        title: 'una petición sin menú',
        categories: undefined,
        details: [{ field: 'categories', message: 'Tu menú necesita al menos un platillo' }],
      },
    ])
    .run(async ({ client, assert }, { categories, details }) => {
      const owner = await createOwnerWithMenu()
      const { id, paths } = await insertDraft(owner)

      const response = await confirm(client, owner, id, { categories })

      response.assertStatus(422)
      assert.equal(response.body().code, 'validation_failed')
      assert.sameDeepMembers(response.body().details, details)
      // Nada cambia: se puede corregir y volver a confirmar.
      assert.deepEqual(await menuOf(owner), OLD_MENU)
      const saved = await MenuImport.findOrFail(id)
      assert.equal(saved.status, 'ready')
      for (const path of paths) assert.isTrue(existsSync(path))
    })

  test('si algo falla a la mitad, el menú de antes sigue entero', async ({ client, assert }) => {
    const owner = await createOwnerWithMenu()
    const { id, paths } = await insertDraft(owner)
    // La base rechaza el segundo platillo, cuando el menú de antes ya se habría borrado.
    await db.rawQuery(
      `alter table dishes add constraint fallo_de_prueba check (name <> 'Arrabiata Picante')`
    )

    const response = await confirm(client, owner, id)

    response.assertStatus(500)
    assert.deepEqual(await menuOf(owner), OLD_MENU)
    const saved = await MenuImport.findOrFail(id)
    assert.equal(saved.status, 'ready')
    for (const path of paths) assert.isTrue(existsSync(path))
  }).teardown(async () => {
    await db.rawQuery('alter table dishes drop constraint if exists fallo_de_prueba')
  })

  test('dos clics a la vez: solo cuenta uno', async ({ client, assert }) => {
    const owner = await createOwner()
    const { id } = await insertDraft(owner)

    const responses = await Promise.all([confirm(client, owner, id), confirm(client, owner, id)])

    assert.sameMembers(
      responses.map((response) => response.status()),
      [200, 409]
    )
    assert.deepEqual(await menuOf(owner), reviewed.categories)
  })

  test('dos borradores a la vez: queda un menú, no una mezcla', async ({ client, assert }) => {
    const owner = await createOwnerWithMenu()
    const pastas = await insertDraft(owner)
    const postres = await insertDraft(owner)
    const desserts = { categories: [{ name: 'Postres', dishes: [flan] }] }

    const responses = await Promise.all([
      confirm(client, owner, pastas.id),
      confirm(client, owner, postres.id, desserts),
    ])

    responses.forEach((response) => response.assertStatus(200))
    assert.deepInclude([reviewed.categories, desserts.categories], await menuOf(owner))
  })
})

test.group('MY-BE-03 · descartar', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('borra las fotos y no toca el menú', async ({ client, assert }) => {
    const owner = await createOwnerWithMenu()
    const { id, paths } = await insertDraft(owner)

    const response = await discard(client, owner, id)

    response.assertStatus(204)
    const saved = await MenuImport.query().where('id', id).preload('files').firstOrFail()
    assert.equal(saved.status, 'discarded')
    assert.isNull(saved.confirmedAt)
    assert.lengthOf(saved.files, 0)
    for (const path of paths) assert.isFalse(existsSync(path))
    assert.deepEqual(await menuOf(owner), OLD_MENU)
  })

  test('si la carta está «{$self}» ya no se confirma ni se descarta')
    .with(['processing', 'failed', 'confirmed', 'discarded'])
    .run(async ({ client, assert }, status) => {
      const owner = await createOwnerWithMenu()
      const { id } = await insertDraft(owner, { status })

      const responses = [await confirm(client, owner, id), await discard(client, owner, id)]

      for (const response of responses) {
        response.assertStatus(409)
        assert.equal(response.body().code, 'not_ready')
      }
      const saved = await MenuImport.findOrFail(id)
      assert.equal(saved.status, status)
      assert.deepEqual(await menuOf(owner), OLD_MENU)
    })
})
