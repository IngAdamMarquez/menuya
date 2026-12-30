import { screen, waitFor } from '@testing-library/react'
import { fakeApi, restaurant, unauthenticated } from '@/test/fake-api'
import { renderApp } from '@/test/render-app'

/** MY-FE-01 · Qué se ve con sesión y sin ella (HU1). */

const signedIn = { status: 200, body: restaurant }
const loginButton = () => screen.findByRole('button', { name: 'Entrar' })
const panelHeading = () => screen.findByRole('heading', { name: 'Mi restaurante' })

describe('MY-FE-01 · sesión', () => {
  test.each(['/', '/panel'])('sin sesión, %s lleva a la entrada', async (path) => {
    fakeApi({ 'GET /restaurant': unauthenticated })
    renderApp(path)

    expect(await loginButton()).toBeInTheDocument()
    expect(window.location.pathname).toBe('/entrar')
  })

  test.each(['/', '/entrar', '/registro'])('con sesión, %s lleva al panel', async (path) => {
    fakeApi({ 'GET /restaurant': signedIn })
    renderApp(path)

    expect(await panelHeading()).toBeInTheDocument()
    expect(window.location.pathname).toBe('/panel')
  })

  test('salir cierra la sesión y vuelve a la entrada', async () => {
    const api = fakeApi({ 'GET /restaurant': signedIn, 'POST /auth/logout': { status: 204 } })
    const user = renderApp('/panel')

    await user.click(await screen.findByRole('button', { name: 'Salir' }))

    expect(await loginButton()).toBeInTheDocument()
    expect(api.callsTo('POST /auth/logout')).toHaveLength(1)
  })

  test('si la sesión caduca al guardar, vuelve a la entrada', async () => {
    fakeApi({ 'GET /restaurant': signedIn, 'PATCH /restaurant': unauthenticated })
    const user = renderApp('/panel')

    await user.click(await screen.findByRole('button', { name: 'Guardar cambios' }))

    expect(await loginButton()).toBeInTheDocument()
  })

  test('si caduca la protección CSRF, la renueva y reintenta una vez sin molestar', async () => {
    const api = fakeApi({
      'GET /restaurant': signedIn,
      'PATCH /restaurant': [
        { status: 403, body: { code: 'csrf_mismatch', message: 'La página caducó' } },
        { status: 200, body: restaurant },
      ],
    })
    const user = renderApp('/panel')

    await user.click(await screen.findByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument()
    expect(api.callsTo('PATCH /restaurant')).toHaveLength(2)
    expect(api.callsTo('GET /restaurant')).toHaveLength(2)
  })

  test('si al abrir no hay conexión, ofrece reintentar en vez de pedir la contraseña', async () => {
    let online = false
    fakeApi({
      'GET /restaurant': () =>
        online ? Promise.resolve(signedIn) : Promise.reject(new TypeError('Failed to fetch')),
    })
    const user = renderApp('/panel')

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectar')
    online = true
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    await waitFor(async () => expect(await panelHeading()).toBeInTheDocument())
  })
})
