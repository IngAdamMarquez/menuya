import type { MenuDraft } from '#extraction/menu_draft'
import type { Extraction, StoredFile } from '#extraction/menu_extractor'
import MenuImport from '#models/menu_import'
import type User from '#models/user'
import { draft } from '#tests/support/drafts'
import { insertImport } from '#tests/support/menu_imports'
import { createCategory, createDish } from '#tests/support/menus'
import { createOwner } from '#tests/support/owners'
import {
  MB,
  brokenPdf,
  disguisedProgram,
  emptyFile,
  pdf,
  photo,
  type Upload,
} from '#tests/support/uploads'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import { existsSync } from 'node:fs'
import { basename } from 'node:path'

/** MY-BE-02 · `POST /menu-imports` (readme, secciones 4 y 6). Ningún test llama a la API de Claude. */

const IMPORTS = '/api/v1/menu-imports'
const MINUTE = 60_000

const extraction: Extraction = {
  draft,
  model: 'modelo-de-prueba',
  inputTokens: 1200,
  outputTokens: 340,
}

/** Sustituye a la IA por una respuesta (o un fallo) a medida y apunta qué archivos recibe. */
async function spyExtractor(answer: () => Extraction | Promise<Extraction> = () => extraction) {
  const { MenuExtractor } = await import('#extraction/menu_extractor')
  const calls: StoredFile[][] = []
  app.container.swap(MenuExtractor, () => ({
    async extract(files: StoredFile[]) {
      calls.push(files)
      return answer()
    },
  }))
  return calls
}

function upload(client: ApiClient, owner: User, files: Upload[]) {
  const request = client.post(IMPORTS).loginAs(owner).withCsrfToken()
  for (const { contents, filename, contentType } of files) {
    request.file('files', contents, { filename, contentType })
  }
  return request
}

const withDishes = (dishes: MenuDraft['categories'][number]['dishes']): Extraction => ({
  ...extraction,
  draft: { categories: [{ name: 'Pastas', dishes }], warnings: [] },
})

test.group('MY-BE-02 · importar la carta', (group) => {
  group.each.setup(() => testUtils.db().truncate())
  group.each.teardown(() => app.container.restoreAll())

  test('en los tests la IA es siempre la grabada', async ({ assert }) => {
    const { MenuExtractor } = await import('#extraction/menu_extractor')
    const { FakeMenuExtractor } = await import('#extraction/fake_menu_extractor')

    assert.instanceOf(await app.container.make(MenuExtractor), FakeMenuExtractor)
  })

  test('la respuesta grabada tiene la forma del borrador y algo que revisar', async ({
    client,
    assert,
  }) => {
    const { MenuDraftSchema } = await import('#extraction/menu_draft')

    const response = await upload(client, await createOwner(), [await photo()])

    response.assertStatus(201)
    assert.isTrue(MenuDraftSchema.safeParse(response.body().draft).success)
    assert.isAbove(response.body().reviewCount, 0)
  })

  test('sin sesión no se importa nada', async ({ client, assert }) => {
    const calls = await spyExtractor()
    const { contents, ...options } = await photo()

    const response = await client.post(IMPORTS).withCsrfToken().file('files', contents, options)

    response.assertStatus(401)
    assert.lengthOf(calls, 0)
  })

  test('sin la cabecera CSRF no se importa nada', async ({ client, assert }) => {
    const calls = await spyExtractor()
    const { contents, ...options } = await photo()

    const response = await client
      .post(IMPORTS)
      .loginAs(await createOwner())
      .file('files', contents, options)

    response.assertStatus(403)
    assert.lengthOf(calls, 0)
  })

  test('dos fotos: devuelve el borrador y lo guarda con lo que costó', async ({
    client,
    assert,
  }) => {
    await spyExtractor()
    const owner = await createOwner()

    const response = await upload(client, owner, [await photo(), await photo({ format: 'png' })])

    response.assertStatus(201)
    const saved = await MenuImport.query().preload('files').firstOrFail()
    response.assertBody({ id: saved.id, status: 'ready', draft, reviewCount: 1 })
    assert.equal(saved.restaurantId, owner.restaurant.id)
    assert.equal(saved.status, 'ready')
    assert.deepEqual(saved.draft, draft)
    assert.equal(saved.model, 'modelo-de-prueba')
    assert.equal(saved.inputTokens, 1200)
    assert.equal(saved.outputTokens, 340)
    assert.isNumber(saved.durationMs)
    assert.isNull(saved.errorCode)
    assert.lengthOf(saved.files, 2)
  })

  test('la IA recibe los archivos guardados, en el orden en que se subieron', async ({
    client,
    assert,
  }) => {
    const calls = await spyExtractor()
    const uploads = [
      await photo({ format: 'webp' }),
      await photo(),
      await photo({ format: 'png', bytes: 5000 }),
    ]

    await upload(client, await createOwner(), uploads)

    const types = ['image/webp', 'image/jpeg', 'image/png']
    assert.deepEqual(
      calls[0].map(({ mimeType }) => mimeType),
      types
    )
    const rows = await db.from('menu_import_files').orderBy('position')
    assert.deepEqual(
      rows.map((row) => [row.position, row.mime_type, row.size_bytes]),
      types.map((type, position) => [position, type, uploads[position].contents.length])
    )
    for (const { path } of calls[0]) {
      assert.isTrue(existsSync(path))
      // Nombre aleatorio: el original no llega al disco.
      assert.notInclude(basename(path), 'carta')
    }
  })

  test('acepta {title}')
    .with([
      { title: 'una sola foto', files: async () => [await photo()] },
      { title: 'una foto de 9 MB', files: async () => [await photo({ bytes: 9 * MB })] },
      {
        title: 'tres fotos de 9 MB',
        files: () => Promise.all([1, 2, 3].map(() => photo({ bytes: 9 * MB }))),
      },
      { title: 'un PDF de 10 páginas', files: async () => [await pdf(10)] },
    ])
    .run(async ({ client }, { files }) => {
      await spyExtractor()

      const response = await upload(client, await createOwner(), await files())

      response.assertStatus(201)
    })

  test('rechaza {title} sin llamar a la IA')
    .with([
      {
        title: 'una petición sin archivos',
        files: async (): Promise<Upload[]> => [],
        details: [{ field: 'files', message: 'Sube al menos una foto o un PDF' }],
      },
      {
        title: 'cuatro fotos',
        files: () => Promise.all([1, 2, 3, 4].map(() => photo())),
        details: [{ field: 'files', message: 'Sube como máximo 3 fotos' }],
      },
      {
        title: 'un programa que dice ser una foto',
        files: async () => [await photo(), disguisedProgram()],
        details: [{ field: 'files.1', message: 'Solo se aceptan fotos JPG, PNG o WebP, o un PDF' }],
      },
      {
        title: 'un archivo vacío',
        files: async () => [emptyFile()],
        details: [{ field: 'files.0', message: 'Solo se aceptan fotos JPG, PNG o WebP, o un PDF' }],
      },
      {
        title: 'una foto de 11 MB',
        files: async () => [await photo(), await photo({ bytes: 11 * MB })],
        details: [{ field: 'files.1', message: 'El archivo pesa más de 10 MB' }],
      },
      {
        title: 'un PDF de 12 páginas',
        files: async () => [await pdf(12)],
        details: [{ field: 'files.0', message: 'El PDF tiene más de 10 páginas' }],
      },
      {
        title: 'un PDF dañado',
        files: async () => [brokenPdf()],
        details: [{ field: 'files.0', message: 'No se puede abrir este PDF' }],
      },
      {
        title: 'un PDF junto con una foto',
        files: async () => [await pdf(1), await photo()],
        details: [{ field: 'files', message: 'Sube un solo PDF, sin fotos' }],
      },
    ])
    .run(async ({ client, assert }, { files, details }) => {
      const calls = await spyExtractor()

      const response = await upload(client, await createOwner(), await files())

      response.assertStatus(422)
      assert.equal(response.body().code, 'invalid_files')
      assert.deepEqual(response.body().details, details)
      assert.lengthOf(calls, 0)
      // Tampoco gasta uno de los intentos de la hora.
      assert.lengthOf(await MenuImport.all(), 0)
    })

  test('cuenta los platillos dudosos: poca confianza o algún motivo', async ({
    client,
    assert,
  }) => {
    const [sure] = draft.categories[0].dishes
    await spyExtractor(() =>
      withDishes([
        sure,
        { ...sure, confidence: 'low' },
        { ...sure, issues: ['maybe_duplicate'] },
        { ...sure, confidence: 'low', issues: ['price_missing', 'name_unclear'] },
      ])
    )

    const response = await upload(client, await createOwner(), [await photo()])

    assert.equal(response.body().reviewCount, 3)
  })

  test('importar no toca el menú: antes hay que confirmar', async ({ client, assert }) => {
    await spyExtractor()
    const owner = await createOwner()
    await createDish(await createCategory(owner))

    const response = await upload(client, owner, [await photo()])

    response.assertStatus(201)
    const dishes = await db.from('dishes').select('name')
    assert.deepEqual(dishes, [{ name: 'Agua de jamaica' }])
  })
})

test.group('MY-BE-02 · cuando la IA no puede', (group) => {
  group.each.setup(() => testUtils.db().truncate())
  group.each.teardown(() => app.container.restoreAll())

  test('sin platillos responde 422 y la importación queda fallida, con su coste', async ({
    client,
    assert,
  }) => {
    await spyExtractor(() => withDishes([]))

    const response = await upload(client, await createOwner(), [await photo()])

    response.assertStatus(422)
    response.assertBody({
      code: 'unreadable',
      message: 'No encontramos platillos en esa imagen',
    })
    const saved = await MenuImport.firstOrFail()
    assert.equal(saved.status, 'failed')
    assert.equal(saved.errorCode, 'unreadable')
    assert.equal(saved.inputTokens, 1200)
  })

  test('{title} responde 502 y la importación queda fallida')
    .with([
      { title: 'si la IA falla', code: 'extraction_failed' as const },
      { title: 'si tarda demasiado', code: 'timeout' as const },
    ])
    .run(async ({ client, assert }, { code }) => {
      const { ExtractionError } = await import('#extraction/menu_extractor')
      await spyExtractor(() => {
        throw new ExtractionError(code)
      })

      const response = await upload(client, await createOwner(), [await photo()])

      response.assertStatus(502)
      assert.equal(response.body().code, code)
      const saved = await MenuImport.firstOrFail()
      assert.equal(saved.status, 'failed')
      assert.equal(saved.errorCode, code)
      assert.isNumber(saved.durationMs)
    })

  test('un fallo inesperado no deja la importación a medias ni cuenta detalles', async ({
    client,
    assert,
  }) => {
    await spyExtractor(() => {
      throw new Error('clave-secreta-123')
    })

    const response = await upload(client, await createOwner(), [await photo()])

    response.assertStatus(502)
    assert.equal(response.body().code, 'extraction_failed')
    assert.notInclude(response.text(), 'clave-secreta')
    const saved = await MenuImport.firstOrFail()
    assert.equal(saved.status, 'failed')
  })

  test('si no hay borrador que revisar, las fotos se borran', async ({ client, assert }) => {
    const calls = await spyExtractor(() => withDishes([]))

    await upload(client, await createOwner(), [await photo(), await photo()])

    assert.lengthOf(calls[0], 2)
    for (const { path } of calls[0]) assert.isFalse(existsSync(path))
    const files = await db.from('menu_import_files')
    assert.lengthOf(files, 0)
  })
})

test.group('MY-BE-02 · límite de 10 por hora', (group) => {
  group.each.setup(() => testUtils.db().truncate())
  group.each.teardown(() => app.container.restoreAll())

  const minutesAgo = (minutes: number) => ({
    status: 'failed',
    created_at: new Date(Date.now() - minutes * MINUTE),
  })

  test('la undécima recibe 429 y cuánto falta para reintentar', async ({ client, assert }) => {
    const calls = await spyExtractor()
    const owner = await createOwner()
    // La más antigua, de hace 50 minutos, deja hueco dentro de 10.
    for (let i = 0; i < 10; i++) await insertImport(owner.restaurant.id, minutesAgo(50 - i))

    const response = await upload(client, owner, [await photo()])

    response.assertStatus(429)
    assert.equal(response.body().code, 'rate_limited')
    const seconds = Number(response.header('retry-after'))
    assert.isAtLeast(seconds, 590)
    assert.isAtMost(seconds, 600)
    assert.lengthOf(calls, 0)
  })

  test('no cuentan las de hace más de una hora ni las de otro restaurante', async ({ client }) => {
    await spyExtractor()
    const owner = await createOwner()
    const other = await createOwner({ email: 'otra@ejemplo.test', slug: 'ajeno' })
    for (let i = 0; i < 9; i++) await insertImport(owner.restaurant.id, minutesAgo(5))
    for (let i = 0; i < 3; i++) await insertImport(owner.restaurant.id, minutesAgo(61))
    for (let i = 0; i < 3; i++) await insertImport(other.restaurant.id, minutesAgo(5))

    const response = await upload(client, owner, [await photo()])

    response.assertStatus(201)
  })

  test('dos a la vez no se cuelan por el último hueco', async ({ client, assert }) => {
    const calls = await spyExtractor()
    const owner = await createOwner()
    for (let i = 0; i < 9; i++) await insertImport(owner.restaurant.id, minutesAgo(5))
    const files = [await photo()]

    const responses = await Promise.all([
      upload(client, owner, files),
      upload(client, owner, files),
    ])

    assert.sameMembers(
      responses.map((response) => response.status()),
      [201, 429]
    )
    assert.lengthOf(calls, 1)
  })
})
