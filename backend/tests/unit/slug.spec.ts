import { test } from '@japa/runner'

/** MY-BE-01 · La dirección del menú sale del nombre del restaurante (HU1). */

test.group('MY-BE-01 · slug a partir del nombre', () => {
  test('"{name}" da "{slug}"')
    .with([
      { name: 'La Trattoria', slug: 'la-trattoria' },
      { name: 'Café Ñandú', slug: 'cafe-nandu' },
      { name: '  Tacos & Más!!  ', slug: 'tacos-mas' },
      { name: "D'Angelo -- Pizzas", slug: 'd-angelo-pizzas' },
      { name: 'Ok', slug: 'ok-menu' },
      { name: '🍕', slug: 'menu' },
    ])
    .run(async ({ assert }, { name, slug }) => {
      const { slugFromName } = await import('#services/slug')

      assert.equal(slugFromName(name), slug)
    })

  test('no pasa de 60 caracteres ni acaba en guion', async ({ assert }) => {
    const { slugFromName } = await import('#services/slug')

    const slug = slugFromName(`${'a'.repeat(59)} b`)

    assert.equal(slug, 'a'.repeat(59))
  })

  test('el sufijo se añade sin pasar de 60 caracteres', async ({ assert }) => {
    const { withSuffix } = await import('#services/slug')

    assert.equal(withSuffix('la-trattoria', 2), 'la-trattoria-2')
    assert.equal(withSuffix('a'.repeat(60), 12), `${'a'.repeat(57)}-12`)
    assert.equal(withSuffix(`${'a'.repeat(57)}-bc`, 2), `${'a'.repeat(57)}-2`)
  })
})
