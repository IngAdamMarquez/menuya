import Category from '#models/category'
import Dish from '#models/dish'
import type User from '#models/user'

/** Crean el menú directamente en la base, para los tests que ya parten de uno. */
export function createCategory(owner: User, name = 'Bebidas', position = 0): Promise<Category> {
  return Category.create({ restaurantId: owner.restaurant.id, name, position })
}

export function createDish(category: Category, overrides: Partial<Dish> = {}): Promise<Dish> {
  return Dish.create({
    categoryId: category.id,
    name: 'Agua de jamaica',
    description: null,
    priceCents: 3500,
    isAvailable: true,
    position: 0,
    ...overrides,
  })
}
