export const UNIQUE_VIOLATION = '23505'
export const CHECK_VIOLATION = '23514'
export const NOT_NULL_VIOLATION = '23502'
export const FOREIGN_KEY_VIOLATION = '23503'
export const VALUE_TOO_LONG = '22001'
export const INVALID_NUMBER = '22P02'

/** Ejecuta la consulta y devuelve el código de error de PostgreSQL, o null si la aceptó. */
export async function pgErrorCode(query: PromiseLike<unknown>): Promise<string | null> {
  try {
    await query
    return null
  } catch (error) {
    return error instanceof Error && 'code' in error ? String(error.code) : String(error)
  }
}
