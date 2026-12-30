import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '@/api/client'
import { getCategories, getDishes, type Category, type Dish } from '@/api/menu'
import { useSession } from '@/features/session/session-context'

type MenuState =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; categories: Category[]; dishes: Dish[] }

/** Cambia el que tenga el mismo id, o lo añade al final si es nuevo. */
function upsert<T extends { id: number }>(list: T[], item: T): T[] {
  return list.some(({ id }) => id === item.id)
    ? list.map((current) => (current.id === item.id ? item : current))
    : [...list, item]
}

/** El menú que se ve en pantalla. Cada cambio se aplica aquí cuando el servidor ya lo guardó. */
export function useMenu() {
  const { forget } = useSession()
  const [state, setState] = useState<MenuState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    Promise.all([getCategories(), getDishes()]).then(
      ([categories, dishes]) => {
        if (current) setState({ status: 'ready', categories, dishes })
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
  }, [attempt, forget])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((count) => count + 1)
  }, [])

  const change = (
    update: (menu: { categories: Category[]; dishes: Dish[] }) => {
      categories?: Category[]
      dishes?: Dish[]
    },
  ) => setState((menu) => (menu.status === 'ready' ? { ...menu, ...update(menu) } : menu))

  return {
    state,
    retry,
    saveCategory: (category: Category) =>
      change(({ categories }) => ({ categories: upsert(categories, category) })),
    removeCategory: (id: number) =>
      change(({ categories, dishes }) => ({
        categories: categories.filter((category) => category.id !== id),
        dishes: dishes.filter((dish) => dish.categoryId !== id),
      })),
    saveDish: (dish: Dish) => change(({ dishes }) => ({ dishes: upsert(dishes, dish) })),
    removeDish: (id: number) =>
      change(({ dishes }) => ({ dishes: dishes.filter((dish) => dish.id !== id) })),
  }
}
