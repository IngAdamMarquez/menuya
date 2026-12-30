import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { fakeApi, restaurant } from '@/test/fake-api'
import { renderApp } from '@/test/render-app'

/** MY-FE-02 · Revisar el borrador y confirmarlo (HU2). */

const dish = (name: string, priceCents: number | null, issues: string[] = []) => ({
  name,
  description: null as string | null,
  priceCents,
  confidence: issues.length > 0 ? 'low' : 'high',
  issues,
})

const draft = {
  categories: [
    {
      name: 'Pastas',
      dishes: [
        { ...dish('Carbonara', 18500), description: 'Con panceta y yema' },
        dish('Arrabiata', null, ['price_unreadable']),
      ],
    },
    { name: 'Postres', dishes: [dish('Flan', 6500), dish('Pay de qeso', 7050, ['name_unclear'])] },
  ],
  warnings: ['La segunda foto está cortada por el borde derecho'],
}

type Replies = Parameters<typeof fakeApi>[0]

async function openReview(replies: Replies = {}, categories: object[] = draft.categories) {
  const api = fakeApi({
    'GET /restaurant': { status: 200, body: restaurant },
    'GET /menu-imports/42': {
      status: 200,
      body: { id: 42, status: 'ready', draft: { ...draft, categories }, reviewCount: 2 },
    },
    'POST /menu-imports/42/confirm': {
      status: 200,
      body: { categoriesCreated: 2, dishesCreated: 4 },
    },
    'POST /menu-imports/42/discard': { status: 204 },
    'GET /categories': { status: 200, body: [] },
    'GET /dishes': { status: 200, body: [] },
    ...replies,
  })
  const user = renderApp('/panel/cargar/42')
  await screen.findByRole('heading', { name: 'Revisa tu carta' })
  return { api, user }
}

const button = (name: string) => screen.getByRole('button', { name })
const section = (name: string) => screen.getByRole('region', { name })
const row = (name: string) => screen.getByRole('group', { name })
const inRow = (name: string) => within(row(name))
const price = (name: string) => inRow(name).getByLabelText('Precio')
const confirmed = (api: ReturnType<typeof fakeApi>) => api.callsTo('POST /menu-imports/42/confirm')

const withDishes = (dishCount: number) => ({
  'GET /restaurant': { status: 200, body: { ...restaurant, dishCount } },
})

describe('MY-FE-02 · ver el borrador', () => {
  test('lo dudoso va arriba, resaltado y con su motivo; lo demás, en su categoría', async () => {
    await openReview()

    const doubtful = section('2 platillos necesitan tu revisión')
    expect(doubtful).toContainElement(row('Arrabiata'))
    expect(doubtful).toContainElement(row('Pay de qeso'))
    expect(row('Arrabiata')).toHaveTextContent('No se leyó el precio')
    expect(row('Arrabiata')).toHaveTextContent('Pastas')
    expect(row('Pay de qeso')).toHaveTextContent('El nombre no se lee bien')

    const pastas = section('Pastas')
    expect(doubtful.compareDocumentPosition(pastas)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(pastas).toContainElement(row('Carbonara'))
    expect(inRow('Carbonara').getByLabelText('Descripción')).toHaveValue('Con panceta y yema')
    expect(price('Carbonara')).toHaveValue('185')
    expect(price('Pay de qeso')).toHaveValue('70.50')
    expect(screen.getByText(draft.warnings[0])).toBeInTheDocument()
  })

  test('al entrar no salta a ningún campo: abriría el teclado sobre la carta', async () => {
    await openReview()

    expect(document.body).toHaveFocus()
  })

  test('cada duda se explica con palabras', async () => {
    const issues = ['price_unreadable', 'price_missing', 'name_unclear', 'maybe_duplicate']
    await openReview({}, [
      { name: 'Pastas', dishes: [dish('Todas', 100, issues), { ...dish('Ninguna', 100), confidence: 'low' }] },
    ])

    for (const reason of [
      'No se leyó el precio',
      'No trae precio en la carta',
      'El nombre no se lee bien',
      'Puede estar repetido',
    ]) {
      expect(row('Todas')).toHaveTextContent(reason)
    }
    expect(row('Ninguna')).toHaveTextContent('Revisa que esté bien leído')
  })

  test('«Está bien» lo pasa a su categoría y baja el contador', async () => {
    const { user } = await openReview()
    expect(inRow('Arrabiata').getByRole('button', { name: 'Está bien' })).toBeDisabled()

    await user.click(inRow('Pay de qeso').getByRole('button', { name: 'Está bien' }))

    expect(section('Postres')).toContainElement(row('Pay de qeso'))
    expect(section('1 platillo necesita tu revisión')).toContainElement(row('Arrabiata'))

    await user.type(price('Arrabiata'), '170')
    await user.click(inRow('Arrabiata').getByRole('button', { name: 'Está bien' }))

    expect(section('Pastas')).toContainElement(row('Arrabiata'))
    expect(screen.queryByText(/tu revisión/)).not.toBeInTheDocument()
  })

  test('al recargar la página vuelve el borrador, con lo que ya habías corregido', async () => {
    const { user } = await openReview()
    await user.type(price('Arrabiata'), '170')
    await user.click(inRow('Flan').getByRole('button', { name: 'Quitar Flan' }))

    cleanup()
    await openReview()

    expect(price('Arrabiata')).toHaveValue('170')
    expect(screen.queryByRole('group', { name: 'Flan' })).not.toBeInTheDocument()
  })

  test.each([
    {
      title: 'ya se confirmó',
      reply: { status: 200, body: { id: 42, status: 'confirmed', draft, reviewCount: 2 } },
    },
    {
      title: 'no existe',
      reply: { status: 404, body: { code: 'not_found', message: 'No existe' } },
    },
  ])('si el borrador $title, ofrece cargar otra carta', async ({ reply }) => {
    fakeApi({
      'GET /restaurant': { status: 200, body: restaurant },
      'GET /menu-imports/42': reply,
    })
    const user = renderApp('/panel/cargar/42')

    expect(await screen.findByText('Este borrador ya no está disponible')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Cargar otra carta' }))

    expect(await screen.findByRole('heading', { name: 'Carga tu carta' })).toBeInTheDocument()
  })

  test('si no se pudo cargar, permite reintentar', async () => {
    let online = false
    const body = { id: 42, status: 'ready', draft, reviewCount: 2 }
    fakeApi({
      'GET /restaurant': { status: 200, body: restaurant },
      'GET /menu-imports/42': () =>
        online ? Promise.resolve({ status: 200, body }) : Promise.reject(new TypeError('offline')),
    })
    const user = renderApp('/panel/cargar/42')
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectar')

    online = true
    await user.click(button('Reintentar'))

    expect(await screen.findByRole('group', { name: 'Carbonara' })).toBeInTheDocument()
  })
})

describe('MY-FE-02 · corregir y confirmar', () => {
  test('con un precio vacío no deja confirmar y señala cuál', async () => {
    const { user } = await openReview()

    expect(button('Confirmar')).toBeDisabled()
    expect(price('Arrabiata')).toBeInvalid()
    expect(price('Arrabiata')).toHaveAccessibleDescription('El precio es obligatorio')
    expect(price('Carbonara')).toBeValid()
    expect(screen.getByText('Falta corregir 1 platillo')).toBeInTheDocument()

    await user.type(price('Arrabiata'), '170')

    expect(price('Arrabiata')).toBeValid()
    expect(button('Confirmar')).toBeEnabled()
  })

  test.each([
    { field: 'Precio', value: 'abc', message: 'Escribe el precio con números' },
    { field: 'Precio', value: '-5', message: 'El precio no puede ser negativo' },
    { field: 'Nombre', value: ' ', message: 'Escribe el nombre del platillo' },
  ])('tampoco con «$value» en $field', async ({ field, value, message }) => {
    const { user } = await openReview({}, [{ name: 'Pastas', dishes: [dish('Carbonara', 18500)] }])
    const input = screen.getByLabelText(field)

    await user.clear(input)
    await user.type(input, value)

    expect(input).toHaveAccessibleDescription(message)
    expect(button('Confirmar')).toBeDisabled()
  })

  test('una categoría sin nombre tampoco se confirma', async () => {
    const { user } = await openReview({}, [{ name: 'Pastas', dishes: [dish('Carbonara', 18500)] }])
    const name = screen.getByLabelText('Nombre de la categoría')

    await user.clear(name)

    expect(name).toHaveAccessibleDescription('Escribe el nombre de la categoría')
    expect(button('Confirmar')).toBeDisabled()
    expect(screen.getByText('Falta el nombre de 1 categoría')).toBeInTheDocument()
  })

  test('el aviso de lo que falta lleva hasta ese platillo', async () => {
    const { user } = await openReview()

    await user.click(button('Falta corregir 1 platillo'))

    expect(price('Arrabiata')).toHaveFocus()
  })

  test('confirma lo corregido, en el orden de la carta y en centavos', async () => {
    const { api, user } = await openReview()

    await user.type(price('Arrabiata'), '1,170.50')
    const name = inRow('Pay de qeso').getByLabelText('Nombre')
    await user.clear(name)
    await user.type(name, 'Pay de queso')
    await user.click(button('Quitar Flan'))
    const category = within(section('Pastas')).getByLabelText('Nombre de la categoría')
    await user.type(category, ' frescas')
    await user.click(button('Confirmar'))

    expect(await screen.findByRole('heading', { name: 'Mi menú' })).toBeInTheDocument()
    expect(await screen.findByText('Se crearon 4 platillos')).toBeInTheDocument()
    expect(confirmed(api)).toHaveLength(1)
    expect(confirmed(api)[0].body).toEqual({
      categories: [
        {
          name: 'Pastas frescas',
          dishes: [
            { name: 'Carbonara', description: 'Con panceta y yema', priceCents: 18500 },
            { name: 'Arrabiata', description: '', priceCents: 117050 },
          ],
        },
        { name: 'Postres', dishes: [{ name: 'Pay de queso', description: '', priceCents: 7050 }] },
      ],
    })
    // Lo que se guardó por si recargabas ya no hace falta.
    expect(sessionStorage).toHaveLength(0)
  })

  test('si ya tienes platillos, antes dice cuántos se sustituyen', async () => {
    const { api, user } = await openReview(withDishes(24))
    await user.type(price('Arrabiata'), '170')

    await user.click(button('Confirmar'))
    const question = await screen.findByRole('alertdialog')
    expect(question).toHaveTextContent('Esto sustituye los 24 platillos de tu menú actual')
    await user.click(within(question).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(confirmed(api)).toHaveLength(0)

    await user.click(button('Confirmar'))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sustituir' }),
    )

    expect(await screen.findByRole('heading', { name: 'Mi menú' })).toBeInTheDocument()
    expect(confirmed(api)).toHaveLength(1)
  })

  test('cuenta los platillos de ahora, no los que había al entrar', async () => {
    const { user } = await openReview({
      'GET /restaurant': [
        { status: 200, body: { ...restaurant, dishCount: 0 } },
        { status: 200, body: { ...restaurant, dishCount: 1 } },
      ],
    })
    await user.type(price('Arrabiata'), '170')

    await user.click(button('Confirmar'))

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'Esto sustituye el único platillo de tu menú actual',
    )
  })

  test('una categoría sin platillos desaparece, y un menú vacío no se confirma', async () => {
    const { user } = await openReview({}, [
      { name: 'Pastas', dishes: [dish('Carbonara', 18500)] },
      { name: 'Postres', dishes: [dish('Flan', 6500)] },
    ])

    await user.click(button('Quitar Flan'))
    expect(screen.queryByRole('region', { name: 'Postres' })).not.toBeInTheDocument()
    expect(button('Confirmar')).toBeEnabled()

    await user.click(button('Quitar Carbonara'))
    expect(button('Confirmar')).toBeDisabled()
    expect(screen.getByText('No queda ningún platillo')).toBeInTheDocument()
  })

  test('señala el platillo que rechaza el servidor, aunque hayas quitado otros', async () => {
    const message = 'El precio máximo es $999,999.99'
    const { user } = await openReview({
      'POST /menu-imports/42/confirm': {
        status: 422,
        body: {
          code: 'validation_failed',
          message: 'Revisa los campos señalados',
          // Sin Pastas ni Flan, el pay es el primero de la primera categoría.
          details: [{ field: 'categories.0.dishes.0.priceCents', message }],
        },
      },
    })
    for (const name of ['Carbonara', 'Arrabiata', 'Flan']) {
      await user.click(button(`Quitar ${name}`))
    }

    await user.click(button('Confirmar'))

    await waitFor(() => expect(price('Pay de qeso')).toBeInvalid())
    expect(price('Pay de qeso')).toHaveAccessibleDescription(message)
    // Al corregirlo se puede volver a confirmar.
    await user.type(price('Pay de qeso'), '{Backspace}')
    expect(button('Confirmar')).toBeEnabled()
  })

  test('si no se pudo confirmar, lo dice y no pierde lo corregido', async () => {
    const message = 'Este borrador no está pendiente de revisar'
    const { user } = await openReview({
      'POST /menu-imports/42/confirm': { status: 409, body: { code: 'not_ready', message } },
    })
    await user.type(price('Arrabiata'), '170')

    await user.click(button('Confirmar'))

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(price('Arrabiata')).toHaveValue('170')
  })

  test('descartar pregunta antes y vuelve a cargar la carta', async () => {
    const { api, user } = await openReview()

    await user.click(button('Descartar'))
    const question = await screen.findByRole('alertdialog')
    expect(question).toHaveTextContent('Tu menú actual no cambia')
    await user.click(within(question).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(api.callsTo('POST /menu-imports/42/discard')).toHaveLength(0)

    await user.click(button('Descartar'))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Descartar' }),
    )

    expect(await screen.findByRole('heading', { name: 'Carga tu carta' })).toBeInTheDocument()
    expect(sessionStorage).toHaveLength(0)
  })
})
