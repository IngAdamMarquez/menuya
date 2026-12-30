import { api } from './client'

export interface Restaurant {
  name: string
  slug: string
  tagline: string | null
  primaryColor: string
  currency: string
  isPublished: boolean
  isSlugLocked: boolean
  dishCount: number
}

export interface Account {
  user: { email: string; fullName: string }
  restaurant: Restaurant
}

export interface Registration {
  fullName: string
  restaurantName: string
  email: string
  password: string
}

export type RestaurantChanges = Partial<
  Pick<Restaurant, 'name' | 'tagline' | 'primaryColor' | 'slug'>
>

export const register = (data: Registration) => api<Account>('POST', '/auth/register', data)

export const logIn = (data: { email: string; password: string }) =>
  api<Account>('POST', '/auth/login', data)

export const logOut = () => api<void>('POST', '/auth/logout')

export const getRestaurant = () => api<Restaurant>('GET', '/restaurant')

export const updateRestaurant = (changes: RestaurantChanges) =>
  api<Restaurant>('PATCH', '/restaurant', changes)

export const publishMenu = () => api<Restaurant>('POST', '/restaurant/publish')

export const unpublishMenu = () => api<Restaurant>('POST', '/restaurant/unpublish')
