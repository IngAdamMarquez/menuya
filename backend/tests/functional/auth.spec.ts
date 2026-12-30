import { createOwner, PASSWORD, registration } from '#tests/support/owners'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'

const REGISTER = '/api/v1/auth/register'
const LOGIN = '/api/v1/auth/login'
const LOGOUT = '/api/v1/auth/logout'

test.group('MY-BE-01 · registro', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('crea la cuenta y el restaurante, con su slug y el color de MenuYa', async ({
    client,
    assert,
  }) => {
    const response = await client.post(REGISTER).withCsrfToken().json(registration)

    response.assertStatus(201)
    response.assertBody({
      user: { email: 'ana@ejemplo.test', fullName: 'Ana Prueba' },
      restaurant: {
        name: 'La Trattoria',
        slug: 'la-trattoria',
        tagline: null,
        primaryColor: '#FF6B35',
        currency: 'MXN',
        isPublished: false,
        isSlugLocked: false,
        dishCount: 0,
      },
    })
    assert.lengthOf(await db.from('users'), 1)
    assert.lengthOf(await db.from('restaurants'), 1)
  })

  test('si el slug ya existe, usa el siguiente sufijo libre', async ({ client, assert }) => {
    await createOwner({ email: 'uno@ejemplo.test', slug: 'la-trattoria' })
    await createOwner({ email: 'dos@ejemplo.test', slug: 'la-trattoria-2' })

    const response = await client.post(REGISTER).withCsrfToken().json(registration)

    response.assertStatus(201)
    assert.equal(response.body().restaurant.slug, 'la-trattoria-3')
  })

  test('dos registros a la vez con el mismo nombre reciben slugs distintos', async ({
    client,
    assert,
  }) => {
    const responses = await Promise.all(
      ['uno@ejemplo.test', 'dos@ejemplo.test', 'tres@ejemplo.test'].map((email) =>
        client
          .post(REGISTER)
          .withCsrfToken()
          .json({ ...registration, email })
      )
    )

    responses.forEach((response) => response.assertStatus(201))
    const slugs = responses.map((response) => response.body().restaurant.slug)
    assert.sameMembers(slugs, ['la-trattoria', 'la-trattoria-2', 'la-trattoria-3'])
  })

  test('un correo ya registrado da error y no crea nada', async ({ client, assert }) => {
    await createOwner()

    const response = await client
      .post(REGISTER)
      .withCsrfToken()
      .json({ ...registration, email: 'ANA@ejemplo.test', restaurantName: 'Otro Lugar' })

    response.assertStatus(422)
    response.assertBodyContains({ code: 'validation_failed', details: [{ field: 'email' }] })
    assert.lengthOf(await db.from('users'), 1)
    assert.lengthOf(await db.from('restaurants'), 1)
  })

  test('dos registros a la vez con el mismo correo: solo entra uno', async ({ client, assert }) => {
    const responses = await Promise.all(
      [1, 2].map(() => client.post(REGISTER).withCsrfToken().json(registration))
    )

    assert.sameMembers(
      responses.map((response) => response.status()),
      [201, 422]
    )
    assert.lengthOf(await db.from('users'), 1)
    assert.lengthOf(await db.from('restaurants'), 1)
  })

  test('señala el campo {field} cuando no es válido')
    .with([
      { field: 'email', value: 'no-es-un-correo' },
      { field: 'password', value: '1234567' },
      { field: 'fullName', value: '   ' },
      { field: 'restaurantName', value: '' },
    ])
    .run(async ({ client, assert }, { field, value }) => {
      const response = await client
        .post(REGISTER)
        .withCsrfToken()
        .json({ ...registration, [field]: value })

      response.assertStatus(422)
      assert.equal(response.body().code, 'validation_failed')
      assert.deepEqual(
        response.body().details.map((detail: { field: string }) => detail.field),
        [field]
      )
      assert.isNotEmpty(response.body().details[0].message)
      assert.lengthOf(await db.from('users'), 0)
    })
})

test.group('MY-BE-01 · entrada', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('entra con sus datos, sin importar las mayúsculas del correo', async ({ client }) => {
    await createOwner()

    const response = await client
      .post(LOGIN)
      .withCsrfToken()
      .json({ email: 'Ana@Ejemplo.TEST', password: PASSWORD })

    response.assertStatus(200)
    response.assertBodyContains({
      user: { email: 'ana@ejemplo.test' },
      restaurant: { slug: 'la-trattoria' },
    })
  })

  test('el error no revela si el correo existe', async ({ client, assert }) => {
    await createOwner()

    const wrongPassword = await client
      .post(LOGIN)
      .withCsrfToken()
      .json({ email: registration.email, password: 'otra-clave' })
    const unknownEmail = await client
      .post(LOGIN)
      .withCsrfToken()
      .json({ email: 'nadie@ejemplo.test', password: PASSWORD })

    wrongPassword.assertStatus(401)
    unknownEmail.assertStatus(401)
    assert.equal(wrongPassword.body().code, 'invalid_credentials')
    assert.deepEqual(wrongPassword.body(), unknownEmail.body())
  })
})

test.group('MY-BE-01 · protección CSRF', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('sin la cabecera, {$self} responde 403 y no hace nada')
    .with([REGISTER, LOGIN, LOGOUT])
    .run(async ({ client, assert }, url) => {
      const response = await client.post(url).json(registration)

      response.assertStatus(403)
      assert.equal(response.body().code, 'csrf_mismatch')
      assert.lengthOf(await db.from('users'), 0)
    })
})

/**
 * El mismo camino que hará el navegador, con cookies de verdad y sin atajos de test:
 * la primera petición trae la cookie XSRF-TOKEN y el frontend la reenvía en la cabecera.
 */
test.group('MY-BE-01 · recorrido completo con cookies', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('registrarse deja la sesión iniciada, y salir la cierra', async ({ assert }) => {
    const cookies = new Map<string, string>()
    const setCookies: string[] = []

    async function request(method: string, path: string, body?: object) {
      const response = await fetch(`http://${process.env.HOST}:${process.env.PORT}${path}`, {
        method,
        headers: {
          'content-type': 'application/json',
          'cookie': [...cookies].map(([name, value]) => `${name}=${value}`).join('; '),
          'x-xsrf-token': decodeURIComponent(cookies.get('XSRF-TOKEN') ?? ''),
        },
        body: body && JSON.stringify(body),
      })
      for (const cookie of response.headers.getSetCookie()) {
        setCookies.push(cookie)
        const [pair] = cookie.split(';')
        cookies.set(pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1))
      }
      return response
    }

    const anonymous = await request('GET', '/api/v1/restaurant')
    assert.equal(anonymous.status, 401)
    assert.isTrue(cookies.has('XSRF-TOKEN'), 'la primera respuesta trae la cookie XSRF-TOKEN')

    const registered = await request('POST', REGISTER, registration)
    assert.equal(registered.status, 201)

    const panel = await request('GET', '/api/v1/restaurant')
    assert.equal(panel.status, 200)
    assert.propertyVal(await panel.json(), 'slug', 'la-trattoria')

    const loggedOut = await request('POST', LOGOUT)
    assert.equal(loggedOut.status, 204)
    const afterLogout = await request('GET', '/api/v1/restaurant')
    assert.equal(afterLogout.status, 401)

    const sessionCookie = setCookies.find((cookie) => cookie.startsWith('adonis-session='))
    assert.match(sessionCookie ?? '', /HttpOnly/i)
    assert.match(sessionCookie ?? '', /SameSite=Lax/i)
  })
})
