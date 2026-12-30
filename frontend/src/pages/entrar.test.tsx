import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { account, fakeApi, unauthenticated } from '@/test/fake-api'
import { renderApp } from '@/test/render-app'

/** MY-FE-01 · Entrada (HU1). */

const LOGIN = 'POST /auth/login'

async function logIn(user: UserEvent) {
  await user.type(await screen.findByLabelText('Correo'), 'ana@ejemplo.test')
  await user.type(screen.getByLabelText('Contraseña'), 'una-clave-de-prueba')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('MY-FE-01 · entrada', () => {
  test('con sus datos, el dueño llega a su panel', async () => {
    const api = fakeApi({
      'GET /restaurant': unauthenticated,
      [LOGIN]: { status: 200, body: account },
    })
    const user = renderApp('/entrar')

    await logIn(user)

    expect(await screen.findByRole('heading', { name: 'Mi restaurante' })).toBeInTheDocument()
    expect(api.callsTo(LOGIN)[0].body).toEqual({
      email: 'ana@ejemplo.test',
      password: 'una-clave-de-prueba',
    })
  })

  test('con datos erróneos ve un mensaje general, sin señalar cuál falla', async () => {
    fakeApi({
      'GET /restaurant': unauthenticated,
      [LOGIN]: {
        status: 401,
        body: {
          code: 'invalid_credentials',
          message: 'El correo o la contraseña no son correctos',
        },
      },
    })
    const user = renderApp('/entrar')

    await logIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El correo o la contraseña no son correctos',
    )
    expect(screen.getByLabelText('Correo')).toBeValid()
    expect(screen.getByLabelText('Contraseña')).toBeValid()
  })

  test('se puede ir del registro a la entrada y volver', async () => {
    fakeApi({ 'GET /restaurant': unauthenticated })
    const user = renderApp('/entrar')

    await user.click(await screen.findByRole('link', { name: 'Crea tu cuenta' }))
    expect(await screen.findByRole('button', { name: 'Crear mi cuenta' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Entra' }))
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })
})
