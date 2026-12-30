import type Category from '#models/category'
import type Dish from '#models/dish'

export function presentCategory(category: Category) {
  return { id: category.id, name: category.name }
}

export function presentDish(dish: Dish) {
  return {
    id: dish.id,
    categoryId: dish.categoryId,
    name: dish.name,
    description: dish.description,
    priceCents: dish.priceCents,
    isAvailable: dish.isAvailable,
  }
}
