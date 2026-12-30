import { errors } from '@vinejs/vine'

interface ApiErrorOptions extends ErrorOptions {
  details?: { field: string; message: string }[]
  headers?: Record<string, string>
}

/**
 * Un error previsto de la API: llega al cliente como `{ code, message, details? }` (readme, sección 4).
 * `cause` solo va al registro del servidor.
 */
export class ApiError extends Error {
  readonly details?: ApiErrorOptions['details']
  readonly headers: Record<string, string>

  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    { details, headers = {}, ...options }: ApiErrorOptions = {}
  ) {
    super(message, options)
    this.details = details
    this.headers = headers
  }
}

/** Error junto a un campo, con la misma forma que los del validador. */
export function fieldError(field: string, message: string) {
  return new errors.E_VALIDATION_ERROR([{ field, message }])
}

/** ¿Falló la consulta porque ya existe una fila con ese valor único? */
export function violatesUnique(error: unknown, constraint: string): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    error.code === '23505' &&
    'constraint' in error &&
    error.constraint === constraint
  )
}
