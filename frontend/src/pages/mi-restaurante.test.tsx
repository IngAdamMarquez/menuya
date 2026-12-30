import { fireEvent, screen, waitFor } from '@testing-library/react'
import { fakeApi, restaurant } from '@/test/fake-api'
import { renderApp } from '@/test/render-app'

/** MY-FE-01 · Datos del restaurante (HU1). */

const UPDATE = 'PATCH /restaurant'
const save = () => screen.getByRole('button', { name: 'Guardar cambios' })

describe('MY-FE-01 · datos del restaurante', () => {
  test('muestra los datos actuales y la dirección completa del menú', async () => {
    fakeApi({
      'GET /restaurant': { status: 200, body: { ...restaurant, tagline: 'Cocina italiana' } },
    })
    renderApp('/panel')

    expect(await screen.findByLabelText('Nombre del restaurante')).toHaveValue('La Trattoria')
    expect(screen.getByLabelText('Frase corta')).toHaveValue('Cocina italiana')
    expect(screen.getByLabelText('Color principal')).toHaveValue('#ff6b35')
    expect(screen.getByLabelText('Dirección de tu menú')).toHaveValue('la-trattoria')
    expect(screen.getByText(/\/m\/la-trattoria$/)).toBeInTheDocument()
  })

  test('guarda los cambios y lo confirma', async () => {
    const changed = {
      name: 'La Nueva',
      tagline: 'Pizzas a la leña',
      primaryColor: '#1a73e8',
      slug: 'la-nueva',
    }
    const api = fakeApi({
      'GET /restaurant': { status: 200, body: restaurant },
      [UPDATE]: { status: 200, body: { ...restaurant, ...changed } },
    })
    const user = renderApp('/panel')

    const name = await screen.findByLabelText('Nombre del restaurante')
    await user.clear(name)
    await user.type(name, changed.name)
    await user.type(screen.getByLabelText('Frase corta'), changed.tagline)
    fireEvent.change(screen.getByLabelText('Color principal'), {
      target: { value: changed.primaryColor },
    })
    const slug = screen.getByLabelText('Dirección de tu menú')
    await user.clear(slug)
    await user.type(slug, changed.slug)
    await user.click(save())

    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument()
    expect(api.callsTo(UPDATE)[0].body).toEqual(changed)
  })

  test('la vista previa enseña el nombre, la frase y el color mientras se editan', async () => {
    fakeApi({ 'GET /restaurant': { status: 200, body: restaurant } })
    const user = renderApp('/panel')

    await user.type(await screen.findByLabelText('Frase corta'), 'Pizzas a la leña')
    fireEvent.change(screen.getByLabelText('Color principal'), { target: { value: '#1a73e8' } })

    const preview = screen.getByRole('region', { name: 'Así se verá tu menú' })
    expect(preview).toHaveTextContent('La Trattoria')
    expect(preview).toHaveTextContent('Pizzas a la leña')
    expect(preview.style.getPropertyValue('--brand')).toBe('#1a73e8')
  })

  test('un slug ocupado se señala en su campo', async () => {
    fakeApi({
      'GET /restaurant': { status: 200, body: restaurant },
      [UPDATE]: {
        status: 422,
        body: {
          code: 'validation_failed',
          message: 'Revisa los campos señalados',
          details: [{ field: 'slug', message: 'Esa dirección ya está ocupada' }],
        },
      },
    })
    const user = renderApp('/panel')

    await user.click(await screen.findByRole('button', { name: 'Guardar cambios' }))

    const slug = screen.getByLabelText('Dirección de tu menú')
    await waitFor(() => expect(slug).toBeInvalid())
    expect(slug).toHaveAccessibleDescription(
      expect.stringContaining('Esa dirección ya está ocupada'),
    )
    expect(screen.queryByText('Cambios guardados')).not.toBeInTheDocument()
  })

  test('tras publicar por primera vez, la dirección no se edita y explica por qué', async () => {
    const api = fakeApi({
      'GET /restaurant': { status: 200, body: { ...restaurant, isSlugLocked: true } },
      [UPDATE]: { status: 200, body: { ...restaurant, isSlugLocked: true } },
    })
    const user = renderApp('/panel')

    const slug = await screen.findByLabelText('Dirección de tu menú')
    expect(slug).toBeDisabled()
    expect(slug).toHaveAccessibleDescription(expect.stringContaining('QR'))

    await user.click(save())
    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument()
    expect(api.callsTo(UPDATE)[0].body).not.toHaveProperty('slug')
  })
})
