import Restaurant from '#models/restaurant'
import type User from '#models/user'
import { waitUntilBlocked } from '#tests/support/locks'
import { createCategory, createDish } from '#tests/support/menus'
import { createOwner } from '#tests/support/owners'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

/** MY-BE-05 · publicar y retirar el menú, y fijar su dirección (HU4). */

const RESTAURANT = '/api/v1/restaurant'
const PUBLISH = `${RESTAURANT}/publish`
const UNPUBLISH = `${RESTAURANT}/unpublish`

const post = (client: ApiClient, owner: User, url: string) =>
  client.post(url).loginAs(owner).withCsrfToken()

const changeSlug = (client: ApiClient, owner: User, slug: string) =>
  client.patch(RESTAURANT).loginAs(owner).withCsrfToken().json({ slug })

const savedOf = (owner: User) => Restaurant.findOrFail(owner.restaurant.id)

async function createOwnerWithMenu(overrides: Parameters<typeof createOwner>[0] = {}) {
  const owner = await createOwner(overrides)
  await createDish(await createCategory(owner))
  return owner
}

const lastWeek = DateTime.now().minus({ days: 7 }).startOf('second')

/** Un restaurante que se publicó la semana pasada. */
async function createPublishedOwner(overrides: { publishedAt?: DateTime | null } = {}) {
  const owner = await createOwnerWithMenu()
  await owner.restaurant
    .merge({ publishedAt: lastWeek, slugLockedAt: lastWeek, ...overrides })
    .save()
  return owner
}

test.group('MY-BE-05 · quién puede publicar', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('sin sesión, {url} responde 401')
    .with([{ url: PUBLISH }, { url: UNPUBLISH }])
    .run(async ({ client, assert }, { url }) => {
      const response = await client.post(url).withCsrfToken()

      response.assertStatus(401)
      assert.equal(response.body().code, 'unauthenticated')
    })

  test('sin la cabecera CSRF no se publica', async ({ client, assert }) => {
    const owner = await createOwnerWithMenu()

    const response = await client.post(PUBLISH).loginAs(owner)

    response.assertStatus(403)
    const saved = await savedOf(owner)
    assert.isNull(saved.publishedAt)
  })

  test('solo toca el restaurante de la sesión, aunque el cuerpo diga otro', async ({
    client,
    assert,
  }) => {
    const other = await createOwnerWithMenu({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    const owner = await createOwnerWithMenu()

    const response = await post(client, owner, PUBLISH).json({
      id: other.restaurant.id,
      slug: 'ajeno',
    })

    response.assertStatus(200)
    response.assertBodyContains({ slug: 'la-trattoria', isPublished: true })
    const untouched = await savedOf(other)
    assert.isNull(untouched.publishedAt)
    assert.isNull(untouched.slugLockedAt)
  })
})

test.group('MY-BE-05 · publicar', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('publica el menú y fija su dirección', async ({ client, assert }) => {
    const owner = await createOwnerWithMenu()

    const response = await post(client, owner, PUBLISH)

    response.assertStatus(200)
    const published = {
      name: 'La Trattoria',
      slug: 'la-trattoria',
      tagline: null,
      primaryColor: '#FF6B35',
      currency: 'MXN',
      isPublished: true,
      isSlugLocked: true,
      dishCount: 1,
    }
    response.assertBody(published)
    const read = await client.get(RESTAURANT).loginAs(owner)
    read.assertBody(published)
    const saved = await savedOf(owner)
    assert.isNotNull(saved.publishedAt)
    assert.isNotNull(saved.slugLockedAt)
  })

  test('no publica {title}, y dice por qué')
    .with([
      { title: 'un menú vacío', prepare: async () => {} },
      {
        title: 'un menú con categorías pero sin platillos',
        prepare: async (owner: User) => {
          await createCategory(owner)
        },
      },
      {
        title: 'contando los platillos de otro restaurante',
        prepare: async () => {
          await createOwnerWithMenu({ email: 'otra@ejemplo.test', slug: 'ajeno' })
        },
      },
    ])
    .run(async ({ client, assert }, { prepare }) => {
      const owner = await createOwner()
      await prepare(owner)

      const response = await post(client, owner, PUBLISH)

      response.assertStatus(422)
      response.assertBody({
        code: 'empty_menu',
        message: 'Agrega al menos un platillo para poder publicar tu menú',
      })
      const saved = await savedOf(owner)
      assert.isNull(saved.publishedAt)
      // Sin QR que romper, la dirección todavía se puede cambiar.
      assert.isNull(saved.slugLockedAt)
    })

  test('con todo agotado sí se publica: mañana puede volver a haber', async ({ client }) => {
    const owner = await createOwner()
    await createDish(await createCategory(owner), { isAvailable: false })

    const response = await post(client, owner, PUBLISH)

    response.assertStatus(200)
    response.assertBodyContains({ isPublished: true })
  })

  test('publicar otra vez lo ya publicado no cambia nada', async ({ client, assert }) => {
    const owner = await createPublishedOwner()

    const response = await post(client, owner, PUBLISH)

    response.assertStatus(200)
    response.assertBodyContains({ isPublished: true })
    const saved = await savedOf(owner)
    assert.equal(saved.publishedAt?.toMillis(), lastWeek.toMillis())
    assert.equal(saved.slugLockedAt?.toMillis(), lastWeek.toMillis())
  })
})

test.group('MY-BE-05 · retirar', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('retira el menú sin borrar nada, y la dirección sigue fija', async ({ client, assert }) => {
    const owner = await createPublishedOwner()

    const response = await post(client, owner, UNPUBLISH)

    response.assertStatus(200)
    response.assertBodyContains({
      slug: 'la-trattoria',
      isPublished: false,
      isSlugLocked: true,
      dishCount: 1,
    })
    const saved = await savedOf(owner)
    assert.isNull(saved.publishedAt)
    assert.equal(saved.slugLockedAt?.toMillis(), lastWeek.toMillis())
    const change = await changeSlug(client, owner, 'otra-direccion')
    change.assertStatus(409)
    assert.equal(change.body().code, 'slug_locked')
  })

  test('se puede retirar un menú que se quedó sin platillos', async ({ client }) => {
    const owner = await createPublishedOwner()
    await db.from('dishes').delete()

    const response = await post(client, owner, UNPUBLISH)

    response.assertStatus(200)
    response.assertBodyContains({ isPublished: false, dishCount: 0 })
  })

  test('retirar lo que nunca se publicó no fija la dirección', async ({ client }) => {
    const owner = await createOwnerWithMenu()

    const response = await post(client, owner, UNPUBLISH)

    response.assertStatus(200)
    response.assertBodyContains({ isPublished: false, isSlugLocked: false })
  })

  test('al volver a publicar, la dirección es la misma de la primera vez', async ({
    client,
    assert,
  }) => {
    const owner = await createPublishedOwner({ publishedAt: null })

    const response = await post(client, owner, PUBLISH)

    response.assertStatus(200)
    response.assertBodyContains({ slug: 'la-trattoria', isPublished: true, isSlugLocked: true })
    const saved = await savedOf(owner)
    assert.isAbove(saved.publishedAt!.toMillis(), lastWeek.toMillis())
    assert.equal(saved.slugLockedAt?.toMillis(), lastWeek.toMillis())
  })
})

test.group('MY-BE-05 · publicar y cambiar la dirección a la vez', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('publica con la dirección que quedó guardada, no con la de antes', async ({
    client,
    assert,
  }) => {
    const owner = await createOwnerWithMenu()
    const change = await db.transaction()
    await change
      .from('restaurants')
      .where('id', owner.restaurant.id)
      .update({ slug: 'la-nueva', updated_at: new Date() })

    const publishing = post(client, owner, PUBLISH).then((response) => response)
    await waitUntilBlocked()
    await change.commit()
    const response = await publishing

    response.assertStatus(200)
    // Con esta respuesta se dibuja el QR: tiene que coincidir con lo que hay en la base.
    assert.equal(response.body().slug, 'la-nueva')
    const saved = await savedOf(owner)
    assert.equal(saved.slug, 'la-nueva')
    assert.isNotNull(saved.slugLockedAt)
  })

  test('si se publicó un instante antes, la dirección ya no cambia', async ({ client, assert }) => {
    const owner = await createOwnerWithMenu()
    const publication = await db.transaction()
    await publication
      .from('restaurants')
      .where('id', owner.restaurant.id)
      .update({ published_at: new Date(), slug_locked_at: new Date() })

    const changing = changeSlug(client, owner, 'la-nueva').then((response) => response)
    await waitUntilBlocked()
    await publication.commit()
    const response = await changing

    response.assertStatus(409)
    const saved = await savedOf(owner)
    assert.equal(saved.slug, 'la-trattoria')
  })
})
