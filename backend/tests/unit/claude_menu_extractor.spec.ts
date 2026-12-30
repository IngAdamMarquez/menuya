import { draft } from '#tests/support/drafts'
import { pdf } from '#tests/support/uploads'
import Anthropic from '@anthropic-ai/sdk'
import { test } from '@japa/runner'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { inspect } from 'node:util'
import { tmpdir } from 'node:os'
import sharp from 'sharp'

/**
 * MY-BE-02 · El adaptador real, con la red sustituida: comprueba qué se envía y cómo se interpreta
 * la respuesta. Nada sale del equipo; la calidad de la lectura se mide con `evals/`.
 */

type Fetch = NonNullable<ConstructorParameters<typeof Anthropic>[0]>['fetch']

const answer = (overrides: object = {}) => ({
  id: 'msg_prueba',
  type: 'message',
  role: 'assistant',
  model: 'claude-opus-5-5',
  content: [{ type: 'text', text: JSON.stringify(draft) }],
  stop_reason: 'end_turn',
  stop_sequence: null,
  usage: { input_tokens: 1200, output_tokens: 340 },
  ...overrides,
})

const respond = (body: object, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

async function extractorWith(fetch: Fetch, options?: { timeoutMs: number }) {
  const { ClaudeMenuExtractor } = await import('#extraction/claude_menu_extractor')
  const client = new Anthropic({ apiKey: 'clave-de-prueba', fetch })
  return new ClaudeMenuExtractor(client, options)
}

/** Un extractor que siempre recibe la misma respuesta y apunta lo que se le envía a la API. */
async function recordedExtractor(body: object = answer()) {
  const requests: Anthropic.MessageCreateParams[] = []
  const extractor = await extractorWith(async (_url, init) => {
    requests.push(JSON.parse(String(init?.body)))
    return respond(body)
  })
  return { extractor, requests }
}

async function failureOf(promise: Promise<unknown>) {
  const { ExtractionError } = await import('#extraction/menu_extractor')
  try {
    await promise
  } catch (error) {
    if (error instanceof ExtractionError) return error.code
    throw error
  }
  return null
}

function sentImage(request: Anthropic.MessageCreateParams) {
  const [block] = request.messages[0].content as [Anthropic.ImageBlockParam]
  const source = block.source as Anthropic.Base64ImageSource
  return sharp(Buffer.from(source.data, 'base64'))
}

test.group('MY-BE-02 · adaptador de Claude', (group) => {
  let folder: string

  group.setup(async () => {
    folder = await mkdtemp(join(tmpdir(), 'menuya-'))
    return () => rm(folder, { recursive: true })
  })

  async function photoFile(width: number, height: number, orientation?: number) {
    const path = join(folder, `${width}x${height}.jpg`)
    const image = sharp({ create: { width, height, channels: 3, background: '#c33' } })
    if (orientation) image.withMetadata({ orientation })
    await image.jpeg().toFile(path)
    return { path, mimeType: 'image/jpeg' }
  }

  async function pdfFile() {
    const path = join(folder, 'carta.pdf')
    const { contents } = await pdf(1)
    await writeFile(path, contents)
    return { path, mimeType: 'application/pdf', contents }
  }

  test('pide el borrador con el modelo, el esfuerzo y la forma previstos', async ({ assert }) => {
    const { extractor, requests } = await recordedExtractor()

    await extractor.extract([await photoFile(400, 300), await photoFile(300, 400)])

    const [request] = requests
    assert.equal(request.model, 'claude-opus-5-5')
    assert.equal(request.max_tokens, 16_000)
    assert.equal(request.output_config?.effort, 'low')
    assert.equal(request.output_config?.format?.type, 'json_schema')
    const blocks = request.messages[0].content as Anthropic.ContentBlockParam[]
    assert.deepEqual(
      blocks.filter(({ type }) => type !== 'text').map(({ type }) => type),
      ['image', 'image']
    )
  })

  test('manda el PDF tal cual, como documento', async ({ assert }) => {
    const { extractor, requests } = await recordedExtractor()
    const { contents, ...file } = await pdfFile()

    await extractor.extract([file])

    const [block] = requests[0].messages[0].content as [Anthropic.DocumentBlockParam]
    assert.deepEqual(block, {
      type: 'document',
      source: {
        type: 'base64',
        media_type: 'application/pdf',
        data: contents.toString('base64'),
      },
    })
  })

  test('devuelve el borrador, el modelo y los tokens', async ({ assert }) => {
    const { extractor } = await recordedExtractor()

    const result = await extractor.extract([await photoFile(400, 300)])

    assert.deepEqual(result, {
      draft,
      model: 'claude-opus-5-5',
      inputTokens: 1200,
      outputTokens: 340,
    })
  })

  test('reduce una foto grande al máximo que aprovecha el modelo', async ({ assert }) => {
    const { extractor, requests } = await recordedExtractor()

    await extractor.extract([await photoFile(4000, 3000)])

    const { width, height } = await sentImage(requests[0]).metadata()
    // Guía de visión de Claude: 2576 px de lado y 4784 cuadros de 28 × 28 px.
    assert.isAtMost(width, 2576)
    assert.isAtMost(Math.ceil(width / 28) * Math.ceil(height / 28), 4784)
    assert.isAbove(width, 2100)
    assert.approximately(width / height, 4 / 3, 0.01)
  })

  test('no agranda una foto pequeña', async ({ assert }) => {
    const { extractor, requests } = await recordedExtractor()

    await extractor.extract([await photoFile(400, 300)])

    const { width, height } = await sentImage(requests[0]).metadata()
    assert.deepEqual([width, height], [400, 300])
  })

  test('endereza la foto que el celular guardó girada', async ({ assert }) => {
    const { extractor, requests } = await recordedExtractor()

    await extractor.extract([await photoFile(200, 100, 6)])

    const { width, height } = await sentImage(requests[0]).metadata()
    assert.deepEqual([width, height], [100, 200])
  })

  test('pone fondo blanco a una carta con fondo transparente', async ({ assert }) => {
    const { extractor, requests } = await recordedExtractor()
    const path = join(folder, 'transparente.png')
    const background = { r: 0, g: 0, b: 0, alpha: 0 }
    await sharp({ create: { width: 40, height: 30, channels: 4, background } })
      .png()
      .toFile(path)

    await extractor.extract([{ path, mimeType: 'image/png' }])

    const { channels } = await sentImage(requests[0]).stats()
    channels.forEach(({ mean }) => assert.approximately(mean, 255, 1))
  })

  test('falla si {title}')
    .with([
      {
        title: 'la IA se niega',
        body: answer({ stop_reason: 'refusal', content: [] }),
      },
      {
        title: 'la respuesta se corta a la mitad',
        body: answer({
          stop_reason: 'max_tokens',
          content: [{ type: 'text', text: '{"categories": [' }],
        }),
      },
      {
        title: 'la respuesta se corta aunque parezca completa',
        body: answer({ stop_reason: 'max_tokens' }),
      },
      {
        title: 'el borrador no cumple la forma',
        body: answer({ content: [{ type: 'text', text: '{"categories": []}' }] }),
      },
    ])
    .run(async ({ assert }, { body }) => {
      const { extractor } = await recordedExtractor(body)

      const failure = await failureOf(extractor.extract([await photoFile(400, 300)]))

      assert.equal(failure, 'extraction_failed')
    })

  test('falla si la API rechaza la petición', async ({ assert }) => {
    const extractor = await extractorWith(async () =>
      respond({ type: 'error', error: { type: 'invalid_request_error', message: 'no' } }, 400)
    )

    const failure = await failureOf(extractor.extract([await photoFile(400, 300)]))

    assert.equal(failure, 'extraction_failed')
  })

  test('la clave de la API no aparece en el error', async ({ assert }) => {
    const extractor = await extractorWith(async () =>
      respond({ type: 'error', error: { type: 'authentication_error', message: 'no' } }, 401)
    )

    try {
      await extractor.extract([await photoFile(400, 300)])
      assert.fail('debía fallar')
    } catch (error) {
      assert.notInclude(inspect(error, { depth: null, showHidden: true }), 'clave-de-prueba')
    }
  })

  test('corta al pasar el tiempo máximo, contando los reintentos', async ({ assert }) => {
    let attempts = 0
    const extractor = await extractorWith(
      (_url, init) => {
        attempts++
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('cortada')))
        })
      },
      { timeoutMs: 100 }
    )
    const file = await photoFile(400, 300)
    const start = Date.now()

    const failure = await failureOf(extractor.extract([file]))

    assert.equal(failure, 'timeout')
    assert.isBelow(Date.now() - start, 1000)
    assert.equal(attempts, 1)
  })
})
