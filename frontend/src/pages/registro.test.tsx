import { screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { account, fakeApi, restaurant, unauthenticated } from '@/test/fake-api'
import { renderApp } from '@/test/render-app'

/** MY-FE-01 · Registro (HU1). */

const REGISTER = 'POST /auth/register'

async function fillForm(user: UserEvent) {
  await user.type(await screen.findByLabelText('Tu nombre'), 'Ana Prueba')
  await user.type(screen.getByLabelText('Nombre del restaurante'), 'La Trattoria')
  await user.type(screen.getByLabelText('Correo'), 'ana@ejemplo.test')
  await user.type(screen.getByLabelText('Contraseña'), 'una-clave-de-prueba')
}

const submit = () => screen.getByRole('button', { name: 'Crear mi cuenta' })

describe('MY-FE-01 · registro', () => {
  test('crea la cuenta y lleva al panel con la sesión iniciada', async () => {
    const api = fakeApi({
      'GET /restaurant': unauthenticated,
      [REGISTER]: { status: 201, body: account },
    })
    const user = renderApp('/registro')

    await fillForm(user)
    await user.click(submit())

    expect(await screen.findByRole('heading', { name: 'Mi restaurante' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre del restaurante')).toHaveValue(restaurant.name)
    const [call] = api.callsTo(REGISTER)
    expect(call.body).toEqual({
      fullName: 'Ana Prueba',
      restaurantName: 'La Trattoria',
      email: 'ana@ejemplo.test',
      password: 'una-clave-de-prueba',
    })
    expect(call.credentials).toBe('include')
    expect(call.headers.get('X-XSRF-TOKEN')).toBe('token-de-prueba')
  })

  test('cada error sale junto a su campo y no se pierde lo escrito', async () => {
    fakeApi({
      'GET /restaurant': unauthenticated,
      [REGISTER]: {
        status: 422,
        body: {
          code: 'validation_failed',
          message: 'Revisa los campos señalados',
          details: [
            { field: 'email', message: 'Ya hay una cuenta con este correo' },
            { field: 'password', message: 'Usa al menos 8 caracteres' },
          ],
        },
      },
    })
    const user = renderApp('/registro')

    await fillForm(user)
    await user.click(submit())

    const email = screen.getByLabelText('Correo')
    await waitFor(() => expect(email).toBeInvalid())
    expect(email).toHaveAccessibleDescription('Ya hay una cuenta con este correo')
    expect(email).toHaveValue('ana@ejemplo.test')
    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription(
      expect.stringContaining('Usa al menos 8 caracteres'),
    )
    expect(screen.getByLabelText('Tu nombre')).toBeValid()
  })

  test('mientras se envía, el botón no deja enviar dos veces', async () => {
    let finish = () => {}
    const api = fakeApi({
      'GET /restaurant': unauthenticated,
      [REGISTER]: () =>
        new Promise((resolve) => {
          finish = () => resolve({ status: 201, body: account })
        }),
    })
    const user = renderApp('/registro')

    await fillForm(user)
    const button = submit()
    await user.click(button)

    expect(button).toBeDisabled()
    await user.click(button)
    expect(api.callsTo(REGISTER)).toHaveLength(1)
    finish()
    expect(await screen.findByRole('heading', { name: 'Mi restaurante' })).toBeInTheDocument()
  })

  test('sin conexión, lo dice y deja reintentar', async () => {
    fakeApi({
      'GET /restaurant': unauthenticated,
      [REGISTER]: () => Promise.reject(new TypeError('Failed to fetch')),
    })
    const user = renderApp('/registro')

    await fillForm(user)
    await user.click(submit())

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectar')
    expect(submit()).toBeEnabled()
  })
})
