import Dish from '#models/dish'
import { draft } from '#tests/support/drafts'
import { insertImport } from '#tests/support/menu_imports'
import { createCategory, createDish } from '#tests/support/menus'
import { createOwner } from '#tests/support/owners'
import {
  CHECK_VIOLATION,
  FOREIGN_KEY_VIOLATION,
  NOT_NULL_VIOLATION,
  pgErrorCode,
} from '#tests/support/pg_errors'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'

/**
 * MY-DB-02 · Tablas `menu_imports` y `menu_import_files`, y `dishes.menu_import_id` (readme, 3.2).
 * Las reglas se le exigen a PostgreSQL y no a la aplicación.
 */

const TEN_MB = 10 * 1024 * 1024

async function insertImportOfNewOwner(): Promise<number> {
  const { restaurant } = await createOwner()
  return insertImport(restaurant.id)
}

async function insertFile(importId: number, overrides: Record<string, unknown> = {}) {
  await db.table('menu_import_files').insert({
    menu_import_id: importId,
    storage_path: 'cartas/3f1c.jpg',
    mime_type: 'image/jpeg',
    size_bytes: 2_000_000,
    position: 0,
    ...overrides,
  })
}

test.group('MY-DB-02 · menu_imports', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('nace sin borrador, sin error y sin confirmar', async ({ assert }) => {
    const { restaurant } = await createOwner()
    await insertImport(restaurant.id)

    const row = await db.from('menu_imports').firstOrFail()
    const empty = ['model', 'draft', 'error_code', 'input_tokens', 'output_tokens', 'duration_ms']
    for (const column of [...empty, 'confirmed_at']) assert.isNull(row[column], column)
  })

  test('admite el estado "{$self}"')
    .with(['processing', 'ready', 'failed', 'confirmed', 'discarded'])
    .run(async ({ assert }, status) => {
      const { restaurant } = await createOwner()

      assert.isNull(await pgErrorCode(insertImport(restaurant.id, { status })))
    })

  test('rechaza un estado desconocido', async ({ assert }) => {
    const { restaurant } = await createOwner()

    assert.equal(
      await pgErrorCode(insertImport(restaurant.id, { status: 'done' })),
      CHECK_VIOLATION
    )
  })

  test('exige {$self}')
    .with(['restaurant_id', 'status'])
    .run(async ({ assert }, column) => {
      const { restaurant } = await createOwner()

      const insertion = insertImport(restaurant.id, { [column]: null })

      assert.equal(await pgErrorCode(insertion), NOT_NULL_VIOLATION)
    })
})

test.group('MY-DB-02 · menu_import_files', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('admite un archivo de tipo {$self}')
    .with(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
    .run(async ({ assert }, mimeType) => {
      const importId = await insertImportOfNewOwner()

      assert.isNull(await pgErrorCode(insertFile(importId, { mime_type: mimeType })))
    })

  test('rechaza un archivo de tipo {$self}')
    .with(['image/gif', 'text/html', 'application/x-msdownload'])
    .run(async ({ assert }, mimeType) => {
      const importId = await insertImportOfNewOwner()

      const insertion = insertFile(importId, { mime_type: mimeType })

      assert.equal(await pgErrorCode(insertion), CHECK_VIOLATION)
    })

  test('admite 10 MB justos y ni un byte más', async ({ assert }) => {
    const importId = await insertImportOfNewOwner()

    assert.isNull(await pgErrorCode(insertFile(importId, { size_bytes: TEN_MB })))
    assert.equal(
      await pgErrorCode(insertFile(importId, { size_bytes: TEN_MB + 1 })),
      CHECK_VIOLATION
    )
  })

  test('exige {$self}')
    .with(['menu_import_id', 'storage_path', 'mime_type', 'size_bytes', 'position'])
    .run(async ({ assert }, column) => {
      const importId = await insertImportOfNewOwner()

      const insertion = insertFile(importId, { [column]: null })

      assert.equal(await pgErrorCode(insertion), NOT_NULL_VIOLATION)
    })
})

test.group('MY-DB-02 · borrados', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('al borrar el restaurante se van sus importaciones y sus archivos, no los de otro', async ({
    assert,
  }) => {
    const owner = await createOwner()
    const other = await createOwner({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    await insertFile(await insertImport(owner.restaurant.id))
    const otherImportId = await insertImport(other.restaurant.id)
    await insertFile(otherImportId)

    await owner.restaurant.delete()

    const imports = await db.from('menu_imports').select('id')
    const files = await db.from('menu_import_files').select('menu_import_id')
    assert.deepEqual(imports, [{ id: otherImportId }])
    assert.deepEqual(files, [{ menu_import_id: otherImportId }])
  })

  test('al borrar una importación, sus platillos se quedan en el menú', async ({ assert }) => {
    const owner = await createOwner()
    const importId = await insertImport(owner.restaurant.id)
    const dish = await createDish(await createCategory(owner))
    await db.from('dishes').where('id', dish.id).update({ menu_import_id: importId })

    await db.from('menu_imports').where('id', importId).delete()

    const row = await db.from('dishes').where('id', dish.id).firstOrFail()
    assert.isNull(row.menu_import_id)
  })

  test('un platillo no puede salir de una importación que no existe', async ({ assert }) => {
    const dish = await createDish(await createCategory(await createOwner()))

    const update = db.from('dishes').where('id', dish.id).update({ menu_import_id: 999 })

    assert.equal(await pgErrorCode(update), FOREIGN_KEY_VIOLATION)
  })
})

test.group('MY-DB-02 · modelos', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('el borrador se guarda y se recupera idéntico', async ({ assert }) => {
    const { default: MenuImport } = await import('#models/menu_import')
    const { restaurant } = await createOwner()

    const { id } = await MenuImport.create({ restaurantId: restaurant.id, status: 'ready', draft })

    const saved = await MenuImport.findOrFail(id)
    assert.deepEqual(saved.draft, draft)
  })

  test('enlazan la importación con su restaurante y sus archivos', async ({ assert }) => {
    const { default: MenuImport } = await import('#models/menu_import')
    const { restaurant } = await createOwner()
    await insertFile(await insertImport(restaurant.id))

    const menuImport = await MenuImport.query()
      .preload('restaurant')
      .preload('files', (files) => files.preload('menuImport'))
      .firstOrFail()

    assert.equal(menuImport.restaurant.slug, 'la-trattoria')
    assert.equal(menuImport.files[0].storagePath, 'cartas/3f1c.jpg')
    assert.equal(menuImport.files[0].menuImport.id, menuImport.id)
  })

  test('un platillo creado a mano no viene de ninguna importación', async ({ assert }) => {
    await createDish(await createCategory(await createOwner()))

    const dish = await Dish.query().firstOrFail()

    assert.isNull(dish.serialize().menuImportId)
  })
})
