import { useEffect, useRef, useState } from 'react'
import { ApiError } from '@/api/client'
import { useSession } from './session-context'

interface Status {
  pending: boolean
  /** Error general, cuando no es de un campo concreto. */
  message: string | null
  /** El código de ese error, por si la pantalla ofrece algo distinto según cuál sea. */
  code: string | null
  fields: Record<string, string>
}

const IDLE: Status = { pending: false, message: null, code: null, fields: {} }

/** Envía un formulario: bloquea el doble envío, reparte los errores y detecta la sesión caducada. */
export function useSubmit<Area extends HTMLElement = HTMLFormElement>() {
  const { forget } = useSession()
  const [status, setStatus] = useState<Status>(IDLE)
  const formRef = useRef<Area>(null)

  // Lleva al dueño al primer campo con error: en el celular puede quedar fuera de la pantalla.
  useEffect(() => {
    if (Object.keys(status.fields).length === 0) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [status.fields])

  async function submit(action: () => Promise<void>) {
    setStatus({ ...IDLE, pending: true })
    try {
      await action()
      setStatus(IDLE)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'unauthenticated') return forget()
      const known = error instanceof ApiError ? error : null
      const fields = known?.fields ?? {}
      const message = known?.message ?? 'Algo falló. Inténtalo de nuevo'
      setStatus({
        pending: false,
        code: known?.code ?? 'internal_error',
        fields,
        message: Object.keys(fields).length > 0 ? null : message,
      })
    }
  }

  return { ...status, submit, formRef }
}
