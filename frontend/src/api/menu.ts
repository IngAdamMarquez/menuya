import { api } from './client'

export interface Category {
  id: number
  name: string
}

export interface Dish {
  id: number
  categoryId: number
  name: string
  description: string | null
  priceCents: number
  isAvailable: boolean
}

/** Lo que escribe el dueño. El precio puede no ser un número: quien lo rechaza es el servidor. */
export interface DishForm {
  name: string
  description: string
  priceCents: number | string | null
}

export const getCategories = () => api<Category[]>('GET', '/categories')

export const createCategory = (name: string) => api<Category>('POST', '/categories', { name })

export const renameCategory = (id: number, name: string) =>
  api<Category>('PATCH', `/categories/${id}`, { name })

export const deleteCategory = (id: number) => api<void>('DELETE', `/categories/${id}`)

export const getDishes = () => api<Dish[]>('GET', '/dishes')

export const createDish = (categoryId: number, dish: DishForm) =>
  api<Dish>('POST', '/dishes', { categoryId, ...dish })

export const updateDish = (id: number, changes: DishForm | { isAvailable: boolean }) =>
  api<Dish>('PATCH', `/dishes/${id}`, changes)

export const deleteDish = (id: number) => api<void>('DELETE', `/dishes/${id}`)
