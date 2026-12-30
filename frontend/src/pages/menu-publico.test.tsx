import { screen, within } from '@testing-library/react'
import { fakeApi, restaurant } from '@/test/fake-api'
import { renderApp } from '@/test/render-app'

/** MY-FE-05 · El menú que ve el comensal (HU5). */

const MENU = 'GET /public/menus/la-trattoria'

const menu = {
  name: 'La Trattoria',
  tagline: 'Cocina italiana' as string | null,
  primaryColor: '#1a73e8',
  currency: 'MXN',
  categories: [
    {
      name: 'Pastas',
      dishes: [
        {
          name: 'Carbonara Clásica',
          description: 'Spaghetti con panceta, yema y parmesano' as string | null,
          priceCents: 18500,
          isAvailable: true,
        },
        { name: 'Arrabiata Picante', description: null, priceCents: 17050, isAvailable: false },
      ],
    },
    {
      name: 'Postres',
      dishes: [{ name: 'Flan', description: null, priceCents: 6500, isAvailable: true }],
    },
  ],
}
const ok = (body: unknown) => ({ status: 200, body })
const notFound = { status: 404, body: { code: 'not_found', message: 'No existe' } }

const category = (name: string) => screen.findByRole('region', { name })
/** La fila de un platillo, con todo lo que dice. */
const dish = (name: string) => screen.getByText(name).closest('li')!

describe('MY-FE-05 · el menú', () => {
  test('enseña el nombre, la frase y el color del restaurante', async () => {
    fakeApi({ [MENU]: ok(menu) })
    renderApp('/m/la-trattoria')

    expect(await screen.findByRole('heading', { level: 1, name: 'La Trattoria' })).toBeVisible()
    expect(screen.getByText('Cocina italiana')).toBeInTheDocument()
    expect(screen.getByRole('main').style.getPropertyValue('--brand')).toBe('#1a73e8')
    expect(document.title).toBe('La Trattoria · Menú')
  })

  test('enseña cada platillo en su categoría, con descripción y precio en pesos', async () => {
    fakeApi({ [MENU]: ok(menu) })
    renderApp('/m/la-trattoria')

    const pastas = await category('Pastas')

    expect(within(pastas).getAllByRole('listitem')).toHaveLength(2)
    expect(dish('Carbonara Clásica')).toHaveTextContent('Spaghetti con panceta, yema y parmesano')
    expect(within(dish('Carbonara Clásica')).getByText('$185')).toBeInTheDocument()
    expect(within(dish('Arrabiata Picante')).getByText('$170.50')).toBeInTheDocument()
    expect(within(await category('Postres')).getByText('Flan')).toBeInTheDocument()
  })

  test('marca los agotados, y solo esos', async () => {
    fakeApi({ [MENU]: ok(menu) })
    renderApp('/m/la-trattoria')
    await category('Pastas')

    expect(within(dish('Arrabiata Picante')).getByText('Agotado')).toBeInTheDocument()
    expect(within(dish('Carbonara Clásica')).queryByText('Agotado')).not.toBeInTheDocument()
  })

  test('filtra por categoría, y «Todos» las devuelve', async () => {
    fakeApi({ [MENU]: ok(menu) })
    const user = renderApp('/m/la-trattoria')
    const all = await screen.findByRole('button', { name: 'Todos', pressed: true })

    await user.click(screen.getByRole('button', { name: 'Postres' }))

    expect(screen.getByRole('button', { name: 'Postres', pressed: true })).toBeInTheDocument()
    expect(all).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Flan')).toBeInTheDocument()
    expect(screen.queryByText('Carbonara Clásica')).not.toBeInTheDocument()

    await user.click(all)

    expect(screen.getByText('Carbonara Clásica')).toBeInTheDocument()
    expect(screen.getByText('Flan')).toBeInTheDocument()
  })

  test('con una sola categoría no hay nada que filtrar', async () => {
    fakeApi({ [MENU]: ok({ ...menu, categories: menu.categories.slice(0, 1) }) })
    renderApp('/m/la-trattoria')

    await category('Pastas')

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  test('sin platillos, lo dice en vez de quedarse en blanco', async () => {
    fakeApi({ [MENU]: ok({ ...menu, categories: [] }) })
    renderApp('/m/la-trattoria')

    expect(await screen.findByText(/todavía no tiene platillos/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'La Trattoria' })).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('MY-FE-05 · la visita', () => {
  test('una sola petición, y ninguna que abra una sesión', async () => {
    const api = fakeApi({ [MENU]: ok(menu) })
    const user = renderApp('/m/la-trattoria')

    await category('Pastas')
    await user.click(screen.getByRole('button', { name: 'Postres' }))

    expect(api.calls.map(({ route }) => route)).toEqual([MENU])
  })

  test('si no existe o está retirado, enseña una página amable y no pide entrar', async () => {
    const api = fakeApi({ [MENU]: notFound })
    renderApp('/m/la-trattoria')

    expect(
      await screen.findByRole('heading', { name: 'Este menú no está disponible' }),
    ).toBeInTheDocument()
    // Reintentar no serviría de nada, y al comensal no le toca entrar a ningún panel.
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(api.calls).toHaveLength(1)
  })

  test('si falla la conexión, no dice que el menú no existe y deja reintentar', async () => {
    let attempts = 0
    fakeApi({
      [MENU]: async () => {
        if (++attempts === 1) throw new TypeError('sin red')
        return ok(menu)
      },
    })
    const user = renderApp('/m/la-trattoria')

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectar')
    expect(screen.queryByText('Este menú no está disponible')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await category('Pastas')).toBeInTheDocument()
  })
})

describe('MY-FE-05 · desde «Compartir»', () => {
  test('el dueño puede abrir su menú publicado en otra pestaña', async () => {
    const published = { ...restaurant, dishCount: 3, isPublished: true, isSlugLocked: true }
    fakeApi({ 'GET /restaurant': ok(published) })
    renderApp('/panel/compartir')

    const link = await screen.findByRole('link', { name: 'Ver mi menú' })

    expect(link).toHaveAttribute('href', `${window.location.origin}/m/la-trattoria`)
    expect(link).toHaveAttribute('target', '_blank')
  })
})
