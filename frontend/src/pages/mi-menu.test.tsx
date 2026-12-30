import { screen, waitFor, within } from '@testing-library/react'
import { fakeApi, restaurant, unauthenticated } from '@/test/fake-api'
import { renderApp } from '@/test/render-app'

/** MY-FE-03 · Editor del menú (HU3). */

const pastas = { id: 1, name: 'Pastas' }
const drinks = { id: 2, name: 'Bebidas' }
const carbonara = {
  id: 11,
  categoryId: 1,
  name: 'Carbonara',
  description: 'Con panceta y yema',
  priceCents: 18500,
  isAvailable: true,
}
const pesto = {
  id: 12,
  categoryId: 1,
  name: 'Pesto',
  description: null,
  priceCents: 16550,
  isAvailable: false,
}
const lemonade = {
  id: 21,
  categoryId: 2,
  name: 'Limonada',
  description: null,
  priceCents: 4500,
  isAvailable: true,
}

type Replies = Parameters<typeof fakeApi>[0]

function openMenu(replies: Replies = {}) {
  const api = fakeApi({
    'GET /restaurant': { status: 200, body: restaurant },
    'GET /categories': { status: 200, body: [pastas, drinks] },
    'GET /dishes': { status: 200, body: [carbonara, pesto, lemonade] },
    ...replies,
  })
  return { api, user: renderApp('/panel/menu') }
}

const invalid = (field: string, message: string) => ({
  status: 422,
  body: {
    code: 'validation_failed',
    message: 'Revisa los campos señalados',
    details: [{ field, message }],
  },
})
const noConnection = () => Promise.reject(new TypeError('Failed to fetch'))
const button = (name: string) => screen.getByRole('button', { name })
const findButton = (name: string) => screen.findByRole('button', { name })
const available = (name: string) => screen.findByRole('switch', { name: `${name} disponible` })

describe('MY-FE-03 · ver el menú', () => {
  test('se llega desde el panel', async () => {
    fakeApi({
      'GET /restaurant': { status: 200, body: restaurant },
      'GET /categories': { status: 200, body: [pastas] },
      'GET /dishes': { status: 200, body: [carbonara] },
    })
    const user = renderApp('/panel')

    await user.click(await screen.findByRole('link', { name: 'Mi menú' }))

    expect(await screen.findByRole('heading', { name: 'Mi menú' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mi menú' })).toHaveAttribute('aria-current', 'page')
  })

  test('enseña cada categoría en su pestaña, con sus platillos y sus precios', async () => {
    const { user } = openMenu()

    expect(await screen.findByRole('tab', { name: 'Pastas' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByText('Carbonara')).toBeInTheDocument()
    expect(screen.getByText('$185')).toBeInTheDocument()
    expect(screen.getByText('$165.50')).toBeInTheDocument()
    expect(screen.queryByText('Limonada')).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Bebidas' }))

    expect(screen.getByText('Limonada')).toBeInTheDocument()
    expect(screen.queryByText('Carbonara')).not.toBeInTheDocument()
  })

  test('con el menú vacío invita a crear la primera categoría', async () => {
    const { api, user } = openMenu({
      'GET /categories': { status: 200, body: [] },
      'GET /dishes': { status: 200, body: [] },
      'POST /categories': { status: 201, body: pastas },
    })

    expect(await screen.findByText('Tu menú está vacío')).toBeInTheDocument()
    await user.click(button('Nueva categoría'))
    await user.type(await screen.findByLabelText('Nombre'), 'Pastas')
    await user.click(button('Guardar'))

    expect(await screen.findByRole('tab', { name: 'Pastas' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(api.callsTo('POST /categories')[0].body).toEqual({ name: 'Pastas' })
  })

  test('si no se pudo cargar, lo dice y permite reintentar', async () => {
    let online = false
    const { user } = openMenu({
      'GET /categories': () =>
        online ? Promise.resolve({ status: 200, body: [pastas] }) : noConnection(),
    })

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectar')
    online = true
    await user.click(button('Reintentar'))

    expect(await screen.findByText('Carbonara')).toBeInTheDocument()
  })
})

describe('MY-FE-03 · agotado', () => {
  test('se marca en un clic, sin abrir ningún formulario', async () => {
    const { api, user } = openMenu({
      'PATCH /dishes/11': { status: 200, body: { ...carbonara, isAvailable: false } },
    })

    const toggle = await available('Carbonara')
    expect(toggle).toBeChecked()
    await user.click(toggle)

    await waitFor(() => expect(toggle).not.toBeChecked())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.callsTo('PATCH /dishes/11')[0].body).toEqual({ isAvailable: false })
  })

  test('si no se pudo guardar, vuelve a como estaba y avisa', async () => {
    const { user } = openMenu({ 'PATCH /dishes/11': noConnection })

    const toggle = await available('Carbonara')
    await user.click(toggle)

    expect(await screen.findByText(/No pudimos conectar/)).toBeInTheDocument()
    expect(toggle).toBeChecked()
  })

  test('con la sesión caducada lleva a la entrada', async () => {
    const { user } = openMenu({ 'PATCH /dishes/11': unauthenticated })

    await user.click(await available('Carbonara'))

    expect(await findButton('Entrar')).toBeInTheDocument()
  })
})

describe('MY-FE-03 · platillos', () => {
  test('agrega uno a la categoría abierta, con el precio en centavos', async () => {
    const created = {
      id: 22,
      categoryId: 2,
      name: 'Café de olla',
      description: 'Con canela',
      priceCents: 4050,
      isAvailable: true,
    }
    const { api, user } = openMenu({ 'POST /dishes': { status: 201, body: created } })

    await user.click(await screen.findByRole('tab', { name: 'Bebidas' }))
    await user.click(button('Agregar platillo'))
    await user.type(await screen.findByLabelText('Nombre'), 'Café de olla')
    await user.type(screen.getByLabelText('Descripción'), 'Con canela')
    await user.type(screen.getByLabelText('Precio'), '40.50')
    await user.click(button('Guardar'))

    expect(await screen.findByText('$40.50')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.callsTo('POST /dishes')[0].body).toEqual({
      categoryId: 2,
      name: 'Café de olla',
      description: 'Con canela',
      priceCents: 4050,
    })
  })

  test('edita uno a partir de sus datos actuales', async () => {
    const { api, user } = openMenu({
      'PATCH /dishes/11': { status: 200, body: { ...carbonara, priceCents: 19900 } },
    })

    await user.click(await findButton('Editar Carbonara'))
    const price = await screen.findByLabelText('Precio')
    expect(screen.getByLabelText('Nombre')).toHaveValue('Carbonara')
    expect(screen.getByLabelText('Descripción')).toHaveValue('Con panceta y yema')
    expect(price).toHaveValue('185')
    await user.clear(price)
    await user.type(price, '199')
    await user.click(button('Guardar'))

    expect(await screen.findByText('$199')).toBeInTheDocument()
    expect(api.callsTo('PATCH /dishes/11')[0].body).toEqual({
      name: 'Carbonara',
      description: 'Con panceta y yema',
      priceCents: 19900,
    })
  })

  test('un precio vacío se señala en su campo y no cierra el formulario', async () => {
    const { api, user } = openMenu({
      'PATCH /dishes/11': invalid('priceCents', 'El precio es obligatorio'),
    })

    await user.click(await findButton('Editar Carbonara'))
    const price = await screen.findByLabelText('Precio')
    await user.clear(price)
    await user.click(button('Guardar'))

    await waitFor(() => expect(price).toBeInvalid())
    expect(price).toHaveAccessibleDescription(expect.stringContaining('El precio es obligatorio'))
    expect(api.callsTo('PATCH /dishes/11')[0].body).toMatchObject({ priceCents: null })
  })

  test('borra uno solo después de confirmarlo', async () => {
    const { api, user } = openMenu({ 'DELETE /dishes/11': { status: 204 } })

    await user.click(await findButton('Borrar Carbonara'))
    const question = await screen.findByRole('alertdialog')
    expect(question).toHaveTextContent('Carbonara')
    await user.click(within(question).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(api.callsTo('DELETE /dishes/11')).toHaveLength(0)

    await user.click(button('Borrar Carbonara'))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Borrar' }),
    )

    await waitFor(() => expect(screen.queryByText('Carbonara')).not.toBeInTheDocument())
    expect(screen.getByText('Pesto')).toBeInTheDocument()
  })
})

describe('MY-FE-03 · categorías', () => {
  test('renombra la categoría abierta', async () => {
    const { api, user } = openMenu({
      'PATCH /categories/1': { status: 200, body: { id: 1, name: 'Pastas frescas' } },
    })

    await user.click(await findButton('Renombrar categoría'))
    const name = await screen.findByLabelText('Nombre')
    expect(name).toHaveValue('Pastas')
    await user.type(name, ' frescas')
    await user.click(button('Guardar'))

    expect(await screen.findByRole('tab', { name: 'Pastas frescas' })).toBeInTheDocument()
    expect(api.callsTo('PATCH /categories/1')[0].body).toEqual({ name: 'Pastas frescas' })
  })

  test('una repetida se señala en su campo', async () => {
    const message = 'Ya tienes una categoría con ese nombre'
    const { user } = openMenu({ 'POST /categories': invalid('name', message) })

    await user.click(await findButton('Nueva categoría'))
    const name = await screen.findByLabelText('Nombre')
    await user.type(name, 'bebidas')
    await user.click(button('Guardar'))

    await waitFor(() => expect(name).toBeInvalid())
    expect(name).toHaveAccessibleDescription(message)
  })

  test('antes de borrarla dice cuántos platillos se van con ella', async () => {
    const { user } = openMenu({ 'DELETE /categories/1': { status: 204 } })

    await user.click(await findButton('Borrar categoría'))
    const question = await screen.findByRole('alertdialog')
    expect(question).toHaveTextContent('Pastas')
    expect(question).toHaveTextContent('2 platillos')
    await user.click(within(question).getByRole('button', { name: 'Borrar' }))

    await waitFor(() =>
      expect(screen.queryByRole('tab', { name: 'Pastas' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('tab', { name: 'Bebidas' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Limonada')).toBeInTheDocument()
  })

  test('con un solo platillo lo dice en singular', async () => {
    const { user } = openMenu()

    await user.click(await screen.findByRole('tab', { name: 'Bebidas' }))
    await user.click(button('Borrar categoría'))

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(/1 platillo(?!s)/)
  })
})
