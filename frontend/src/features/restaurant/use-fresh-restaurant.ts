import { useCallback, useEffect, useState } from 'react'
import { getRestaurant } from '@/api/account'
import { ApiError } from '@/api/client'
import { useSession } from '@/features/session/session-context'

type LoadState = { status: 'loading' } | { status: 'failed'; message: string } | { status: 'ready' }

/** Vuelve a pedir el restaurante: la sesión guarda el de al entrar, y el menú pudo cambiar desde entonces. */
export function useFreshRestaurant() {
  const { signIn, forget } = useSession()
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    getRestaurant().then(
      (restaurant) => {
        if (!current) return
        signIn(restaurant)
        setState({ status: 'ready' })
      },
      (error: unknown) => {
        if (!current) return
        if (error instanceof ApiError && error.code === 'unauthenticated') return forget()
        const message = error instanceof ApiError ? error.message : 'Algo falló. Inténtalo de nuevo'
        setState({ status: 'failed', message })
      },
    )
    return () => {
      current = false
    }
  }, [attempt, signIn, forget])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((count) => count + 1)
  }, [])

  return { state, retry }
}
