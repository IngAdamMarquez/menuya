import { ApiError } from '#exceptions/api_error'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import { errors as vineErrors } from '@vinejs/vine'

/** Errores del framework que el cliente debe distinguir, con su código y su mensaje. */
const KNOWN_ERRORS: Record<string, { status: number; code: string; message: string }> = {
  E_BAD_CSRF_TOKEN: {
    status: 403,
    code: 'csrf_mismatch',
    message: 'La página caducó. Recárgala e inténtalo de nuevo',
  },
  E_UNAUTHORIZED_ACCESS: {
    status: 401,
    code: 'unauthenticated',
    message: 'Inicia sesión para continuar',
  },
  E_INVALID_CREDENTIALS: {
    status: 401,
    code: 'invalid_credentials',
    message: 'El correo o la contraseña no son correctos',
  },
  E_ROW_NOT_FOUND: { status: 404, code: 'not_found', message: 'No existe' },
  E_ROUTE_NOT_FOUND: { status: 404, code: 'not_found', message: 'No existe' },
}

/** Toda respuesta de error tiene la forma `{ code, message, details? }` y nunca datos internos. */
export default class HttpExceptionHandler extends ExceptionHandler {
  async handle(error: unknown, { response }: HttpContext) {
    if (error instanceof vineErrors.E_VALIDATION_ERROR) {
      const messages: { field: string; message: string }[] = error.messages
      return response.status(422).send({
        code: 'validation_failed',
        message: 'Revisa los campos señalados',
        details: messages.map(({ field, message }) => ({ field, message })),
      })
    }

    if (error instanceof ApiError) {
      const { status, code, message, details, headers } = error
      for (const [name, value] of Object.entries(headers)) response.header(name, value)
      return response.status(status).send({ code, message, details })
    }

    const { code, status } = this.toHttpError(error)
    const known = code ? KNOWN_ERRORS[code] : undefined
    if (known) {
      return response.status(known.status).send({ code: known.code, message: known.message })
    }

    if (status && status >= 400 && status < 500) {
      return response
        .status(status)
        .send({ code: 'invalid_request', message: 'La petición no es válida' })
    }
    return response
      .status(500)
      .send({ code: 'internal_error', message: 'Algo falló. Inténtalo de nuevo' })
  }
}
