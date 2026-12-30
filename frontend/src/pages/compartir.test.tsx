import { screen, waitFor, within } from '@testing-library/react'
import { fakeApi, restaurant, unauthenticated } from '@/test/fake-api'
import { readQr } from '@/test/qr'
import { renderApp } from '@/test/render-app'

/** MY-FE-04 · Compartir: la liga y el QR (HU4). */

const LOAD = 'GET /restaurant'
const PUBLISH = 'POST /restaurant/publish'
const UNPUBLISH = 'POST /restaurant/unpublish'
const LINK = `${window.location.origin}/m/la-trattoria`

const ready = { ...restaurant, dishCount: 3 }
const published = { ...ready, isPublished: true, isSlugLocked: true }
const withdrawn = { ...published, isPublished: false }
const ok = (body: unknown) => ({ status: 200, body })

const button = (name: string) => screen.findByRole('button', { name })
const qr = () => screen.findByRole<HTMLImageElement>('img', { name: 'Código QR de tu menú' })

describe('MY-FE-04 · antes de publicar', () => {
  test('se llega desde el menú del panel', async () => {
    fakeApi({ [LOAD]: ok(ready) })
    const user = renderApp('/panel')

    await user.click(await screen.findByRole('link', { name: 'Compartir' }))

    expect(await screen.findByRole('heading', { name: 'Compartir' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Compartir' })).toHaveAttribute('aria-current', 'page')
  })

  test('con el menú vacío no deja publicar, dice por qué y lleva a «Mi menú»', async () => {
    fakeApi({ [LOAD]: ok(restaurant) })
    renderApp('/panel/compartir')

    expect(await screen.findByText(/Agrega al menos un platillo/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /[Pp]ublicar/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir a Mi menú' })).toHaveAttribute(
      'href',
      '/panel/menu',
    )
  })

  test('enseña la liga y avisa de que quedará fija, con forma de cambiarla antes', async () => {
    fakeApi({ [LOAD]: ok(ready) })
    renderApp('/panel/compartir')

    expect(await screen.findByText(LINK)).toBeInTheDocument()
    expect(screen.getByText(/al publicar queda fija/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cambiarla' })).toHaveAttribute('href', '/panel')
    // Todavía no hay nada que repartir.
    expect(screen.queryByRole('button', { name: 'Copiar liga' })).not.toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /QR/ })).not.toBeInTheDocument()
  })

  test('cuenta los platillos recién agregados, no los que había al entrar', async () => {
    fakeApi({ [LOAD]: [ok(restaurant), ok(ready)] })
    const user = renderApp('/panel')

    await user.click(await screen.findByRole('link', { name: 'Compartir' }))

    expect(await button('Publicar mi menú')).toBeEnabled()
  })

  test('si no se pueden cargar los datos, lo dice y deja reintentar', async () => {
    const failure = { status: 500, body: { code: 'internal_error', message: 'Algo falló' } }
    fakeApi({ [LOAD]: [ok(ready), failure, ok(ready)] })
    const user = renderApp('/panel')
    await user.click(await screen.findByRole('link', { name: 'Compartir' }))

    expect(await screen.findByText('Algo falló')).toBeInTheDocument()
    await user.click(await button('Reintentar'))

    expect(await button('Publicar mi menú')).toBeInTheDocument()
  })

  test('si la sesión caducó, lleva a entrar', async () => {
    fakeApi({ [LOAD]: [ok(ready), unauthenticated] })
    const user = renderApp('/panel')

    await user.click(await screen.findByRole('link', { name: 'Compartir' }))

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })
})

describe('MY-FE-04 · publicar', () => {
  test('al publicar aparecen la liga y un QR que lleva a ella', async () => {
    const api = fakeApi({ [LOAD]: ok(ready), [PUBLISH]: ok(published) })
    const user = renderApp('/panel/compartir')

    await user.click(await button('Publicar mi menú'))

    expect(readQr((await qr()).src).text).toBe(LINK)
    expect(screen.getByText(LINK)).toBeInTheDocument()
    expect(screen.getByText('Publicado')).toBeInTheDocument()
    expect(api.callsTo(PUBLISH)).toHaveLength(1)
  })

  test('mientras publica no se puede pulsar otra vez', async () => {
    const api = fakeApi({ [LOAD]: ok(ready), [PUBLISH]: () => new Promise(() => {}) })
    const user = renderApp('/panel/compartir')
    const publish = await button('Publicar mi menú')

    await user.click(publish)
    await user.click(publish)

    expect(publish).toBeDisabled()
    expect(api.callsTo(PUBLISH)).toHaveLength(1)
  })

  test('si el servidor no deja, dice por qué y sigue sin publicar', async () => {
    const message = 'Agrega al menos un platillo para poder publicar tu menú'
    fakeApi({
      [LOAD]: ok(ready),
      [PUBLISH]: { status: 422, body: { code: 'empty_menu', message } },
    })
    const user = renderApp('/panel/compartir')

    await user.click(await button('Publicar mi menú'))

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.queryByText('Publicado')).not.toBeInTheDocument()
    expect(await button('Publicar mi menú')).toBeEnabled()
  })

  test('tras publicar, «Mi restaurante» ya no deja cambiar la dirección', async () => {
    fakeApi({ [LOAD]: ok(ready), [PUBLISH]: ok(published) })
    const user = renderApp('/panel/compartir')
    await user.click(await button('Publicar mi menú'))
    await qr()

    await user.click(screen.getByRole('link', { name: 'Mi restaurante' }))

    expect(await screen.findByLabelText('Dirección de tu menú')).toBeDisabled()
  })
})

describe('MY-FE-04 · compartir', () => {
  test('copia la liga y lo confirma', async () => {
    fakeApi({ [LOAD]: ok(published) })
    const user = renderApp('/panel/compartir')

    await user.click(await button('Copiar liga'))

    expect(await screen.findByText('Liga copiada')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe(LINK)
  })

  test('si el navegador no deja copiar, pide hacerlo a mano', async () => {
    fakeApi({ [LOAD]: ok(published) })
    const user = renderApp('/panel/compartir')
    const copy = await button('Copiar liga')
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('sin permiso'))

    await user.click(copy)

    expect(await screen.findByText(/Mantén presionada la liga/)).toBeInTheDocument()
    expect(screen.queryByText('Liga copiada')).not.toBeInTheDocument()
  })

  test('descarga el mismo QR en PNG, con tamaño para imprimir', async () => {
    fakeApi({ [LOAD]: ok(published) })
    renderApp('/panel/compartir')

    const image = await qr()
    const download = screen.getByRole('link', { name: 'Descargar QR' })

    expect(download).toHaveAttribute('download', 'qr-la-trattoria.png')
    expect(download).toHaveAttribute('href', image.src)
    // 1000 puntos dan para unos 8 cm impresos con nitidez.
    expect(readQr(image.src).width).toBeGreaterThanOrEqual(1000)
  })

  test('avisa si el menú publicado se quedó sin platillos', async () => {
    fakeApi({ [LOAD]: ok({ ...published, dishCount: 0 }) })
    renderApp('/panel/compartir')

    expect(await screen.findByText(/se está mostrando vacío/)).toBeInTheDocument()
    expect(await qr()).toBeInTheDocument()
  })
})

describe('MY-FE-04 · retirar', () => {
  test('pregunta antes, y cancelar no cambia nada', async () => {
    const api = fakeApi({ [LOAD]: ok(published) })
    const user = renderApp('/panel/compartir')

    await user.click(await button('Retirar mi menú'))
    const dialog = await screen.findByRole('alertdialog', { name: '¿Retirar tu menú?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(screen.getByText('Publicado')).toBeInTheDocument()
    expect(api.callsTo(UNPUBLISH)).toHaveLength(0)
  })

  test('al retirarlo ya no ofrece la liga ni el QR, sino volver a publicar', async () => {
    fakeApi({ [LOAD]: ok(published), [UNPUBLISH]: ok(withdrawn) })
    const user = renderApp('/panel/compartir')

    await user.click(await button('Retirar mi menú'))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Retirar' }))

    expect(await button('Volver a publicar')).toBeInTheDocument()
    expect(screen.getByText('Retirado')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copiar liga' })).not.toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /QR/ })).not.toBeInTheDocument()
    // La dirección ya quedó fija: no tiene sentido ofrecer cambiarla.
    expect(screen.queryByRole('link', { name: 'Cambiarla' })).not.toBeInTheDocument()
  })

  test('al volver a publicar, el QR es idéntico al que ya se imprimió', async () => {
    fakeApi({
      [LOAD]: ok(published),
      [UNPUBLISH]: ok(withdrawn),
      [PUBLISH]: ok(published),
    })
    const user = renderApp('/panel/compartir')
    const printed = (await qr()).src

    await user.click(await button('Retirar mi menú'))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Retirar' }))
    await user.click(await button('Volver a publicar'))

    expect((await qr()).src).toBe(printed)
  })

  test('un menú retirado y vacío tampoco se puede volver a publicar', async () => {
    fakeApi({ [LOAD]: ok({ ...withdrawn, dishCount: 0 }) })
    renderApp('/panel/compartir')

    expect(await screen.findByText(/Agrega al menos un platillo/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Volver a publicar' })).not.toBeInTheDocument()
  })
})
