import { vi } from 'vitest'

/** Lo que devuelve `GET /restaurant` para un dueño que acaba de registrarse. */
export const restaurant = {
  name: 'La Trattoria',
  slug: 'la-trattoria',
  tagline: null as string | null,
  primaryColor: '#FF6B35',
  currency: 'MXN',
  isPublished: false,
  isSlugLocked: false,
  dishCount: 0,
}

export const account = {
  user: { email: 'ana@ejemplo.test', fullName: 'Ana Prueba' },
  restaurant,
}

export const unauthenticated = {
  status: 401,
  body: { code: 'unauthenticated', message: 'Inicia sesión para continuar' },
}

type Reply = { status: number; body?: unknown }
/** Una respuesta fija, o una lista que se consume en orden y repite la última. */
type Replies = Record<string, Reply | Reply[] | (() => Promise<Reply>)>

export interface Call {
  route: string
  body: unknown
  headers: Headers
  credentials?: RequestCredentials
}

/** Sustituye la red, no el cliente de la API: así los tests recorren el código de verdad. */
export function fakeApi(replies: Replies) {
  const calls: Call[] = []

  vi.stubGlobal('fetch', async (input: string | URL, init: RequestInit = {}) => {
    const { pathname } = new URL(String(input), 'http://localhost')
    const route = `${init.method ?? 'GET'} ${pathname.replace('/api/v1', '')}`
    calls.push({
      route,
      // Los archivos se quedan como FormData, para poder mirar qué se envió.
      body: typeof init.body === 'string' ? JSON.parse(init.body) : (init.body ?? undefined),
      headers: new Headers(init.headers),
      credentials: init.credentials,
    })

    const reply = replies[route]
    if (!reply) throw new Error(`Petición inesperada: ${route}`)
    const seen = calls.filter((call) => call.route === route).length
    const { status, body } =
      typeof reply === 'function'
        ? await reply()
        : Array.isArray(reply)
          ? reply[Math.min(seen, reply.length) - 1]
          : reply
    return new Response(body === undefined ? null : JSON.stringify(body), { status })
  })

  return { calls, callsTo: (route: string) => calls.filter((call) => call.route === route) }
}
