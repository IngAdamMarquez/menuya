import Restaurant from '#models/restaurant'
import { createCategory, createDish } from '#tests/support/menus'
import { createOwner } from '#tests/support/owners'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

const RESTAURANT = '/api/v1/restaurant'

test.group('MY-BE-01 · datos del restaurante', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('sin sesión no se pueden ver ni cambiar', async ({ client, assert }) => {
    const read = await client.get(RESTAURANT)
    const update = await client.patch(RESTAURANT).withCsrfToken().json({ name: 'Otro' })

    read.assertStatus(401)
    update.assertStatus(401)
    assert.equal(read.body().code, 'unauthenticated')
  })

  test('devuelve el restaurante del dueño, sin datos de la cuenta', async ({ client }) => {
    const owner = await createOwner()

    const response = await client.get(RESTAURANT).loginAs(owner)

    response.assertStatus(200)
    response.assertBody({
      name: 'La Trattoria',
      slug: 'la-trattoria',
      tagline: null,
      primaryColor: '#FF6B35',
      currency: 'MXN',
      isPublished: false,
      isSlugLocked: false,
      dishCount: 0,
    })
  })

  test('dice cuántos platillos tiene su menú, sin contar los de otros', async ({ client }) => {
    const other = await createOwner({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    await createDish(await createCategory(other))
    const owner = await createOwner()
    await createDish(await createCategory(owner, 'Bebidas'))
    await createDish(await createCategory(owner, 'Postres'), { name: 'Flan', isAvailable: false })

    const read = await client.get(RESTAURANT).loginAs(owner)
    const update = await client
      .patch(RESTAURANT)
      .loginAs(owner)
      .withCsrfToken()
      .json({ name: 'Otro Nombre' })

    read.assertBodyContains({ dishCount: 2 })
    update.assertBodyContains({ dishCount: 2 })
  })

  test('cambia el nombre, la frase, el color y el slug', async ({ client, assert }) => {
    const owner = await createOwner()
    const changes = {
      name: 'La Nueva Trattoria',
      tagline: 'Cocina italiana · Lun–Dom 1pm–10pm',
      primaryColor: '#1A73E8',
      slug: 'la-nueva',
    }

    const response = await client.patch(RESTAURANT).loginAs(owner).withCsrfToken().json(changes)

    response.assertStatus(200)
    response.assertBodyContains(changes)
    const saved = await Restaurant.findOrFail(owner.restaurant.id)
    assert.containSubset(saved.serialize(), changes)
  })

  test('cambiar solo el nombre no toca lo demás, ni el slug', async ({ client }) => {
    const owner = await createOwner()

    const response = await client
      .patch(RESTAURANT)
      .loginAs(owner)
      .withCsrfToken()
      .json({ name: 'Otro Nombre' })

    response.assertStatus(200)
    response.assertBodyContains({ name: 'Otro Nombre', slug: 'la-trattoria', tagline: null })
  })

  test('la frase se puede quitar', async ({ client, assert }) => {
    const owner = await createOwner()
    await owner.restaurant.merge({ tagline: 'Una frase' }).save()

    const response = await client
      .patch(RESTAURANT)
      .loginAs(owner)
      .withCsrfToken()
      .json({ tagline: null })

    response.assertStatus(200)
    assert.isNull(response.body().tagline)
  })

  test('señala el campo {field} cuando no es válido')
    .with([
      { field: 'name', value: '' },
      { field: 'tagline', value: 'a'.repeat(161) },
      { field: 'primaryColor', value: 'naranja' },
      { field: 'slug', value: 'La Trattoria' },
      { field: 'slug', value: 'ab' },
    ])
    .run(async ({ client }, { field, value }) => {
      const owner = await createOwner()

      const response = await client
        .patch(RESTAURANT)
        .loginAs(owner)
        .withCsrfToken()
        .json({ [field]: value })

      response.assertStatus(422)
      response.assertBodyContains({ code: 'validation_failed', details: [{ field }] })
    })

  test('no deja usar el slug de otro restaurante', async ({ client }) => {
    await createOwner({ email: 'otra@ejemplo.test', slug: 'ocupado' })
    const owner = await createOwner()

    const response = await client
      .patch(RESTAURANT)
      .loginAs(owner)
      .withCsrfToken()
      .json({ slug: 'ocupado' })

    response.assertStatus(422)
    response.assertBodyContains({ code: 'validation_failed', details: [{ field: 'slug' }] })
  })

  test('tras publicar una vez, el slug ya no cambia aunque el menú se haya retirado', async ({
    client,
    assert,
  }) => {
    const owner = await createOwner()
    await owner.restaurant.merge({ slugLockedAt: DateTime.now(), publishedAt: null }).save()

    const response = await client
      .patch(RESTAURANT)
      .loginAs(owner)
      .withCsrfToken()
      .json({ slug: 'otro-slug', name: 'Otro Nombre' })

    response.assertStatus(409)
    assert.equal(response.body().code, 'slug_locked')
    const saved = await Restaurant.findOrFail(owner.restaurant.id)
    assert.equal(saved.slug, 'la-trattoria')
    assert.equal(saved.name, 'La Trattoria')
  })

  test('con el slug fijado, reenviar el mismo slug no da error', async ({ client }) => {
    const owner = await createOwner()
    await owner.restaurant.merge({ slugLockedAt: DateTime.now() }).save()

    const response = await client
      .patch(RESTAURANT)
      .loginAs(owner)
      .withCsrfToken()
      .json({ slug: 'la-trattoria', name: 'Otro Nombre' })

    response.assertStatus(200)
    response.assertBodyContains({ name: 'Otro Nombre', isSlugLocked: true })
  })

  test('ignora un id o un dueño en el cuerpo: solo toca el restaurante de la sesión', async ({
    client,
    assert,
  }) => {
    const other = await createOwner({ email: 'otra@ejemplo.test', name: 'Ajeno', slug: 'ajeno' })
    const owner = await createOwner()

    const response = await client
      .patch(RESTAURANT)
      .loginAs(owner)
      .withCsrfToken()
      .json({ id: other.restaurant.id, ownerId: other.id, name: 'Cambiado' })

    response.assertStatus(200)
    const untouched = await Restaurant.findOrFail(other.restaurant.id)
    assert.equal(untouched.name, 'Ajeno')
    assert.equal(untouched.ownerId, other.id)
    const mine = await Restaurant.findOrFail(owner.restaurant.id)
    assert.equal(mine.name, 'Cambiado')
    assert.equal(mine.ownerId, owner.id)
  })

  test('sin la cabecera CSRF no cambia nada', async ({ client, assert }) => {
    const owner = await createOwner()

    const response = await client.patch(RESTAURANT).loginAs(owner).json({ name: 'Otro' })

    response.assertStatus(403)
    const saved = await Restaurant.findOrFail(owner.restaurant.id)
    assert.equal(saved.name, 'La Trattoria')
  })
})
