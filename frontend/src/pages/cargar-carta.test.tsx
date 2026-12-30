import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { fakeApi, restaurant } from '@/test/fake-api'
import { renderApp } from '@/test/render-app'

/** MY-FE-02 · Subir la carta y esperar a la IA (HU2). */

const MB = 1024 * 1024
const PHOTO = 'image/jpeg'
const PDF = 'application/pdf'

const file = (name: string, type = PHOTO, bytes = 1000) =>
  new File([new Uint8Array(bytes)], name, { type })

const ready = { id: 42, status: 'ready', draft: { categories: [], warnings: [] }, reviewCount: 0 }

const failure = (status: number, code: string, message: string, details?: object[]) => ({
  status,
  body: { code, message, details },
})

type Replies = Parameters<typeof fakeApi>[0]

async function openUpload(replies: Replies = {}) {
  const api = fakeApi({
    'GET /restaurant': { status: 200, body: restaurant },
    'GET /menu-imports/42': { status: 200, body: ready },
    ...replies,
  })
  const user = renderApp('/panel/cargar')
  const picker = await screen.findByLabelText('Elegir archivos')
  return { api, user, picker }
}

/** Arrastrar no pasa por el filtro del navegador: así puede llegar cualquier archivo. */
const drop = (...files: File[]) =>
  fireEvent.drop(screen.getByText(/Arrastra aquí/), { dataTransfer: { files } })

const send = () => screen.getByRole('button', { name: 'Leer mi carta' })
const chosen = () => within(screen.getByRole('list', { name: 'Tu carta' })).getAllByRole('listitem')

describe('MY-FE-02 · elegir los archivos', () => {
  test('se llega desde el panel', async () => {
    fakeApi({ 'GET /restaurant': { status: 200, body: restaurant } })
    const user = renderApp('/panel')

    await user.click(await screen.findByRole('link', { name: 'Cargar carta' }))

    expect(await screen.findByRole('heading', { name: 'Carga tu carta' })).toBeInTheDocument()
  })

  test('con el menú vacío, «Mi menú» también lleva aquí', async () => {
    fakeApi({
      'GET /restaurant': { status: 200, body: restaurant },
      'GET /categories': { status: 200, body: [] },
      'GET /dishes': { status: 200, body: [] },
    })
    const user = renderApp('/panel/menu')

    await user.click(await screen.findByRole('link', { name: 'Cargar mi carta con una foto' }))

    expect(await screen.findByRole('heading', { name: 'Carga tu carta' })).toBeInTheDocument()
  })

  test('se pueden añadir fotos de una en una, con la cámara, y quitarlas', async () => {
    const { user, picker } = await openUpload()
    const camera = screen.getByLabelText('Tomar foto')
    expect(camera).toHaveAttribute('capture', 'environment')
    expect(send()).toBeDisabled()

    await user.upload(camera, file('frente.jpg'))
    await user.upload(picker, file('vuelta.jpg'))
    expect(chosen().map((item) => item.textContent)).toEqual([
      expect.stringContaining('frente.jpg'),
      expect.stringContaining('vuelta.jpg'),
    ])

    await user.click(screen.getByRole('button', { name: 'Quitar frente.jpg' }))

    expect(chosen()).toHaveLength(1)
    expect(send()).toBeEnabled()
  })

  test.each([
    {
      title: 'cuatro fotos',
      files: ['1.jpg', '2.jpg', '3.jpg', '4.jpg'].map((name) => file(name)),
      message: 'Sube como máximo 3 fotos',
    },
    {
      title: 'un PDF junto con una foto',
      files: [file('carta.pdf', PDF), file('1.jpg')],
      message: 'Sube un solo PDF, sin fotos',
    },
    {
      title: 'un archivo de Word',
      files: [file('1.jpg'), file('carta.docx', 'application/msword')],
      message: 'Solo se aceptan fotos JPG, PNG o WebP, o un PDF',
      place: 1,
    },
    {
      title: 'una foto de 11 MB',
      files: [file('1.jpg'), file('enorme.jpg', PHOTO, 11 * MB)],
      message: 'El archivo pesa más de 10 MB',
      place: 1,
    },
  ])('con $title no se envía nada y dice por qué', async ({ files, message, place }) => {
    const { api, user } = await openUpload()

    drop(...files)

    const reason = await screen.findByText(message)
    if (place !== undefined) expect(chosen()[place]).toContainElement(reason)
    expect(send()).toBeDisabled()
    await user.click(send())
    expect(api.callsTo('POST /menu-imports')).toHaveLength(0)
  })
})

describe('MY-FE-02 · enviar y esperar', () => {
  test('envía las fotos en orden y lleva a revisar el borrador', async () => {
    const { api, user, picker } = await openUpload({
      'POST /menu-imports': { status: 201, body: ready },
    })

    await user.upload(picker, [file('1.jpg'), file('2.jpg')])
    await user.click(send())

    expect(await screen.findByRole('heading', { name: 'Revisa tu carta' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/panel/cargar/42')
    const [{ body, headers }] = api.callsTo('POST /menu-imports')
    const sent = (body as FormData).getAll('files') as File[]
    expect(sent.map(({ name }) => name)).toEqual(['1.jpg', '2.jpg'])
    expect(headers.get('X-XSRF-TOKEN')).toBe('token-de-prueba')
    // El navegador pone el suyo, con el separador entre archivos.
    expect(headers.has('Content-Type')).toBe(false)
  })

  test('mientras la IA lee, lo dice y no deja enviar dos veces', async () => {
    let answer: (reply: { status: number; body: unknown }) => void = () => {}
    const { api, user, picker } = await openUpload({
      'POST /menu-imports': () => new Promise((resolve) => (answer = resolve)),
    })
    await user.upload(picker, file('1.jpg'))
    const button = send()

    await user.click(button)

    expect(await screen.findByRole('progressbar')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Leyendo tu carta… suele tardar menos de un minuto',
    )
    await user.click(button)
    expect(api.callsTo('POST /menu-imports')).toHaveLength(1)

    answer({ status: 201, body: ready })
    expect(await screen.findByRole('heading', { name: 'Revisa tu carta' })).toBeInTheDocument()
  })

  test('señala el archivo que rechaza el servidor y deja cambiarlo', async () => {
    const { api, user, picker } = await openUpload({
      'POST /menu-imports': [
        failure(422, 'invalid_files', 'No pudimos usar esos archivos', [
          { field: 'files.1', message: 'El PDF tiene más de 10 páginas' },
        ]),
        { status: 201, body: ready },
      ],
    })
    await user.upload(picker, [file('1.jpg'), file('2.jpg')])
    await user.click(send())

    const reason = await screen.findByText('El PDF tiene más de 10 páginas')
    expect(chosen()[1]).toContainElement(reason)

    await user.click(screen.getByRole('button', { name: 'Quitar 2.jpg' }))
    await user.click(send())

    expect(await screen.findByRole('heading', { name: 'Revisa tu carta' })).toBeInTheDocument()
    const { body } = api.callsTo('POST /menu-imports')[1]
    expect((body as FormData).getAll('files')).toHaveLength(1)
  })

  test.each([
    {
      title: 'la foto no es una carta',
      reply: failure(422, 'unreadable', 'No encontramos platillos en esa imagen'),
    },
    {
      title: 'ya fueron 10 en una hora',
      reply: failure(
        429,
        'rate_limited',
        'Llegaste al máximo de 10 cartas por hora. Inténtalo en 12 min',
      ),
    },
  ])('si $title, lo dice y conserva las fotos', async ({ reply }) => {
    const { user, picker } = await openUpload({ 'POST /menu-imports': reply })
    await user.upload(picker, file('1.jpg'))

    await user.click(send())

    expect(await screen.findByRole('alert')).toHaveTextContent(reply.body.message)
    expect(chosen()).toHaveLength(1)
  })

  test('si la IA falla, se puede reintentar con las mismas fotos', async () => {
    const message = 'No pudimos leer tu carta. Inténtalo de nuevo'
    const { api, user, picker } = await openUpload({
      'POST /menu-imports': [
        failure(502, 'extraction_failed', message),
        { status: 201, body: ready },
      ],
    })
    await user.upload(picker, file('1.jpg'))
    await user.click(send())
    expect(await screen.findByRole('alert')).toHaveTextContent(message)

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    await waitFor(() => expect(window.location.pathname).toBe('/panel/cargar/42'))
    expect(api.callsTo('POST /menu-imports')).toHaveLength(2)
  })

  test('si te vas a otra pantalla mientras lee, avisa al terminar sin moverte de ahí', async () => {
    let answer: (reply: { status: number; body: unknown }) => void = () => {}
    const { user, picker } = await openUpload({
      'POST /menu-imports': () => new Promise((resolve) => (answer = resolve)),
    })
    await user.upload(picker, file('1.jpg'))
    await user.click(send())
    await user.click(screen.getByRole('link', { name: 'Mi restaurante' }))

    answer({ status: 201, body: ready })

    expect(await screen.findByText('Tu carta está lista')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Mi restaurante' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Revisar' }))
    expect(await screen.findByRole('heading', { name: 'Revisa tu carta' })).toBeInTheDocument()
  })
})
