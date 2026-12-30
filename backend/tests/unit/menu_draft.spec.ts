import { draft } from '#tests/support/drafts'
import { test } from '@japa/runner'

/** MY-DB-02 · La forma del borrador, la misma que se le exigirá a la IA (readme, sección 3.2). */

const [{ dishes }] = draft.categories
const withCategory = (changes: object) => ({
  ...draft,
  categories: [{ ...draft.categories[0], ...changes }],
})
const withDish = (changes: object) => withCategory({ dishes: [{ ...dishes[0], ...changes }] })

test.group('MY-DB-02 · forma del borrador', () => {
  test('acepta el ejemplo del readme sin cambiarlo', async ({ assert }) => {
    const { MenuDraftSchema } = await import('#extraction/menu_draft')

    assert.deepEqual(MenuDraftSchema.parse(draft), draft)
  })

  test('acepta {title}')
    .with([
      { title: 'una carta sin platillos', value: { categories: [], warnings: [] } },
      { title: 'un precio de cero', value: withDish({ priceCents: 0 }) },
      {
        title: 'los cuatro motivos de revisión',
        value: withDish({
          issues: ['price_unreadable', 'price_missing', 'name_unclear', 'maybe_duplicate'],
        }),
      },
    ])
    .run(async ({ assert }, { value }) => {
      const { MenuDraftSchema } = await import('#extraction/menu_draft')

      assert.isTrue(MenuDraftSchema.safeParse(value).success)
    })

  test('rechaza {title}')
    .with([
      { title: 'un precio negativo', value: withDish({ priceCents: -1 }) },
      { title: 'un precio con decimales', value: withDish({ priceCents: 185.5 }) },
      { title: 'un precio como texto', value: withDish({ priceCents: '$185' }) },
      { title: 'una categoría sin nombre', value: withCategory({ name: undefined }) },
      { title: 'una categoría con el nombre vacío', value: withCategory({ name: '' }) },
      { title: 'una categoría de 61 caracteres', value: withCategory({ name: 'a'.repeat(61) }) },
      { title: 'un platillo con el nombre vacío', value: withDish({ name: '' }) },
      { title: 'un platillo de 121 caracteres', value: withDish({ name: 'a'.repeat(121) }) },
      {
        title: 'una descripción de 501 caracteres',
        value: withDish({ description: 'a'.repeat(501) }),
      },
      { title: 'una confianza desconocida', value: withDish({ confidence: 'medium' }) },
      { title: 'un motivo desconocido', value: withDish({ issues: ['muy_caro'] }) },
      { title: 'que falten los avisos', value: { categories: draft.categories } },
    ])
    .run(async ({ assert }, { value }) => {
      const { MenuDraftSchema } = await import('#extraction/menu_draft')

      assert.isFalse(MenuDraftSchema.safeParse(value).success)
    })
})
