import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getRestaurant, type Restaurant } from '@/api/account'
import { ApiError } from '@/api/client'
import { SessionContext, type Session, type SessionState } from './session-context'

/** La sesión vive en una cookie que el navegador no deja leer: se le pregunta al servidor al abrir. */
async function loadSession(): Promise<SessionState> {
  try {
    return { status: 'signed-in', restaurant: await getRestaurant() }
  } catch (error) {
    if (error instanceof ApiError && error.code === 'unauthenticated') {
      return { status: 'anonymous' }
    }
    const message = error instanceof ApiError ? error.message : 'Algo falló. Inténtalo de nuevo'
    return { status: 'offline', message }
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: 'loading' })

  useEffect(() => {
    let current = true
    loadSession().then((loaded) => {
      if (current) setState(loaded)
    })
    return () => {
      current = false
    }
  }, [])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    loadSession().then(setState)
  }, [])

  const signIn = useCallback(
    (restaurant: Restaurant) => setState({ status: 'signed-in', restaurant }),
    [],
  )
  const forget = useCallback(() => setState({ status: 'anonymous' }), [])

  const session = useMemo<Session>(
    () => ({ state, signIn, forget, retry }),
    [state, signIn, forget, retry],
  )

  return <SessionContext value={session}>{children}</SessionContext>
}
