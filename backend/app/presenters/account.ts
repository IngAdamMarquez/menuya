import type Restaurant from '#models/restaurant'
import type User from '#models/user'

/** Lo que ve el dueño de su restaurante. Los campos se eligen a mano para no filtrar ninguno nuevo. */
export function presentRestaurant(restaurant: Restaurant, dishCount: number) {
  return {
    name: restaurant.name,
    slug: restaurant.slug,
    tagline: restaurant.tagline,
    primaryColor: restaurant.primaryColor,
    currency: restaurant.currency,
    isPublished: restaurant.publishedAt !== null,
    isSlugLocked: restaurant.slugLockedAt !== null,
    dishCount,
  }
}

export function presentAccount(user: User, restaurant: Restaurant, dishCount: number) {
  return {
    user: { email: user.email, fullName: user.fullName },
    restaurant: presentRestaurant(restaurant, dishCount),
  }
}
