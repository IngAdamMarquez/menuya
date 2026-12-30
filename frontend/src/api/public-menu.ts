import { api } from './client'

export interface PublicDish {
  name: string
  description: string | null
  priceCents: number
  isAvailable: boolean
}

export interface PublicCategory {
  name: string
  dishes: PublicDish[]
}

export interface PublicMenu {
  name: string
  tagline: string | null
  primaryColor: string
  currency: string
  categories: PublicCategory[]
}

export const getPublicMenu = (slug: string) =>
  api<PublicMenu>('GET', `/public/menus/${encodeURIComponent(slug)}`)
