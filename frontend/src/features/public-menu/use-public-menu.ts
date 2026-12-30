import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '@/api/client'
import { getPublicMenu, type PublicMenu } from '@/api/public-menu'

type PublicMenuState =
  | { status: 'loading' }
  /** No existe, no se ha publicado o está retirado: el servidor no dice cuál. */
  | { status: 'unavailable' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; menu: PublicMenu }

export function usePublicMenu(slug: string) {
  const [state, setState] = useState<PublicMenuState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    getPublicMenu(slug).then(
      (menu) => {
        if (current) setState({ status: 'ready', menu })
      },
      (error: unknown) => {
        if (!current) return
        if (error instanceof ApiError && error.code === 'not_found') {
          return setState({ status: 'unavailable' })
        }
        const message = error instanceof ApiError ? error.message : 'Algo falló. Inténtalo de nuevo'
        setState({ status: 'failed', message })
      },
    )
    return () => {
      current = false
    }
  }, [slug, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((count) => count + 1)
  }, [])

  return { state, retry }
}
