// En desarrollo la API corre en otro puerto; en producción comparte origen con la SPA.
const API_URL = `${import.meta.env.DEV ? 'http://localhost:3333' : ''}/api/v1`

/** Error con la forma `{ code, message, details? }` de la API, o `connection` si no hubo respuesta. */
export class ApiError extends Error {
  readonly code: string
  /** Mensaje de cada campo señalado por el servidor. */
  readonly fields: Record<string, string>

  constructor(code: string, message: string, details: { field: string; message: string }[] = []) {
    super(message)
    this.code = code
    this.fields = Object.fromEntries(details.map(({ field, message }) => [field, message]))
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

/** Llama a la API. Si la protección CSRF caducó, la renueva y lo intenta una vez más. */
export async function api<T>(method: Method, path: string, body?: object): Promise<T> {
  try {
    return await send<T>(method, path, body)
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'csrf_mismatch') throw error
    // Cualquier lectura trae una cookie XSRF-TOKEN nueva, incluso si responde 401.
    await send('GET', '/restaurant').catch(() => {})
    return send<T>(method, path, body)
  }
}

async function send<T>(method: Method, path: string, body?: object): Promise<T> {
  // Con archivos, el tipo lo pone el navegador: incluye el separador entre uno y otro.
  const files = body instanceof FormData ? body : null
  let response: Response
  try {
    response = await fetch(API_URL + path, {
      method,
      credentials: 'include',
      headers: {
        ...(body && !files && { 'Content-Type': 'application/json' }),
        ...(method !== 'GET' && { 'X-XSRF-TOKEN': xsrfToken() }),
      },
      body: files ?? (body && JSON.stringify(body)),
    })
  } catch {
    throw new ApiError(
      'connection',
      'No pudimos conectar. Revisa tu internet e inténtalo de nuevo',
    )
  }

  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (response.ok) return data
  throw new ApiError(
    data?.code ?? 'internal_error',
    data?.message ?? 'Algo falló. Inténtalo de nuevo',
    data?.details,
  )
}

function xsrfToken(): string {
  const cookie = document.cookie.split('; ').find((pair) => pair.startsWith('XSRF-TOKEN='))
  return decodeURIComponent(cookie?.slice('XSRF-TOKEN='.length) ?? '')
}
