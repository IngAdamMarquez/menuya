import type Restaurant from '#models/restaurant'

/** Lo que ve cualquiera con la liga: ni datos del dueño ni identificadores. */
export function presentPublicMenu(restaurant: Restaurant) {
  return {
    name: restaurant.name,
    tagline: restaurant.tagline,
    primaryColor: restaurant.primaryColor,
    currency: restaurant.currency,
    // Una categoría sin platillos solo le haría perder el tiempo al comensal.
    categories: restaurant.categories
      .filter(({ dishes }) => dishes.length > 0)
      .map(({ name, dishes }) => ({
        name,
        dishes: dishes.map((dish) => ({
          name: dish.name,
          description: dish.description,
          priceCents: dish.priceCents,
          isAvailable: dish.isAvailable,
        })),
      })),
  }
}
