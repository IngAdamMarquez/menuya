import { createContext, useContext } from 'react'
import type { Restaurant } from '@/api/account'

export type SessionState =
  | { status: 'loading' }
  | { status: 'offline'; message: string }
  | { status: 'anonymous' }
  | { status: 'signed-in'; restaurant: Restaurant }

export interface Session {
  state: SessionState
  /** Entra al panel con este restaurante, o actualiza el que ya se ve. */
  signIn: (restaurant: Restaurant) => void
  /** Olvida la sesión en la pantalla: tras salir o cuando el servidor dice que caducó. */
  forget: () => void
  retry: () => void
}

export const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession necesita <SessionProvider>')
  return session
}

/** El restaurante del dueño. Solo para pantallas dentro del panel. */
export function useRestaurant(): Restaurant {
  const { state } = useSession()
  if (state.status !== 'signed-in') throw new Error('useRestaurant solo se usa dentro del panel')
  return state.restaurant
}
