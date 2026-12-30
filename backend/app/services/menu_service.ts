import { fieldError, violatesUnique } from '#exceptions/api_error'
import Category from '#models/category'
import Dish from '#models/dish'
import type Restaurant from '#models/restaurant'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

/**
 * El menú de un restaurante. Toda consulta parte de `categoriesOf` o `dishesOf`: así lo de otro
 * restaurante no se encuentra, igual que si no existiera.
 */

export interface NewDish {
  categoryId: number
  name: string
  description?: string | null
  priceCents: number
}

export interface NewCategory {
  name: string
  dishes: Omit<NewDish, 'categoryId'>[]
}

export interface DishChanges {
  name?: string
  description?: string | null
  priceCents?: number
  isAvailable?: boolean
}

function categoriesOf(restaurant: Restaurant, trx?: TransactionClientContract) {
  return Category.query({ client: trx }).where('restaurantId', restaurant.id)
}

function dishesOf(restaurant: Restaurant, trx?: TransactionClientContract) {
  return Dish.query({ client: trx }).whereHas('category', (category) => {
    category.where('restaurantId', restaurant.id)
  })
}

export async function listCategories(restaurant: Restaurant): Promise<Category[]> {
  return categoriesOf(restaurant).orderBy('position').orderBy('id')
}

export async function createCategory(restaurant: Restaurant, name: string): Promise<Category> {
  const [{ last }] = await categoriesOf(restaurant).max('position as last').pojo<LastPosition>()
  return rejectRepeatedName(
    Category.create({ restaurantId: restaurant.id, name, position: next(last) })
  )
}

export async function renameCategory(
  restaurant: Restaurant,
  id: number,
  name: string
): Promise<Category> {
  const category = await categoriesOf(restaurant).where('id', id).firstOrFail()
  return rejectRepeatedName(category.merge({ name }).save())
}

/** Sus platillos se borran con ella (ON DELETE CASCADE). */
export async function deleteCategory(restaurant: Restaurant, id: number): Promise<void> {
  const category = await categoriesOf(restaurant).where('id', id).firstOrFail()
  await category.delete()
}

export async function countDishes(
  restaurant: Restaurant,
  trx?: TransactionClientContract
): Promise<number> {
  const [{ total }] = await dishesOf(restaurant, trx).count('* as total').pojo<{ total: number }>()
  return total
}

export async function listDishes(restaurant: Restaurant): Promise<Dish[]> {
  const categories = await listCategories(restaurant)
  const dishes = await dishesOf(restaurant).orderBy('position').orderBy('id')
  return categories.flatMap(({ id }) => dishes.filter((dish) => dish.categoryId === id))
}

export async function createDish(
  restaurant: Restaurant,
  { categoryId, ...dish }: NewDish
): Promise<Dish> {
  return db.transaction(async (trx) => {
    // Bloquea la categoría: nadie la borra ni le añade otro platillo mientras se crea este.
    const category = await categoriesOf(restaurant, trx).where('id', categoryId).forUpdate().first()
    if (!category) throw fieldError('categoryId', 'Elige una categoría de tu menú')

    const [{ last }] = await category
      .related('dishes')
      .query()
      .max('position as last')
      .pojo<LastPosition>()
    const created = await category.related('dishes').create({ ...dish, position: next(last) })
    // Trae los valores que pone la base, como que nace disponible.
    return created.refresh()
  })
}

export async function updateDish(
  restaurant: Restaurant,
  id: number,
  changes: DishChanges
): Promise<Dish> {
  const dish = await dishesOf(restaurant).where('id', id).firstOrFail()
  return dish.merge(changes).save()
}

export async function deleteDish(restaurant: Restaurant, id: number): Promise<void> {
  const dish = await dishesOf(restaurant).where('id', id).firstOrFail()
  await dish.delete()
}

/** Borra el menú y pone en su lugar el de una carta. Quien llama decide la transacción. */
export async function replaceMenu(
  restaurant: Restaurant,
  categories: NewCategory[],
  menuImportId: number,
  trx: TransactionClientContract
) {
  await categoriesOf(restaurant, trx).delete()

  const merged = mergeRepeated(categories)
  for (const [position, { name, dishes }] of merged.entries()) {
    const category = await Category.create(
      { restaurantId: restaurant.id, name, position },
      { client: trx }
    )
    await category
      .related('dishes')
      .createMany(dishes.map((dish, index) => ({ ...dish, menuImportId, position: index })))
  }
  return {
    categoriesCreated: merged.length,
    dishesCreated: merged.reduce((total, { dishes }) => total + dishes.length, 0),
  }
}

/** Dos fotos pueden traer la misma categoría: para la base, «Bebidas» y «bebidas» son una sola. */
function mergeRepeated(categories: NewCategory[]): NewCategory[] {
  const byName = new Map<string, NewCategory>()
  for (const { name, dishes } of categories) {
    const key = name.toLowerCase()
    const first = byName.get(key)
    byName.set(key, { name: first?.name ?? name, dishes: [...(first?.dishes ?? []), ...dishes] })
  }
  return [...byName.values()]
}

interface LastPosition {
  last: number | null
}

/** Lo nuevo va al final. */
function next(last: number | null): number {
  return last === null ? 0 : last + 1
}

/** Si un nombre está repetido lo decide la base: así tampoco se cuelan dos a la vez. */
async function rejectRepeatedName(saving: Promise<Category>): Promise<Category> {
  try {
    return await saving
  } catch (error) {
    if (violatesUnique(error, 'categories_restaurant_id_name_unique')) {
      throw fieldError('name', 'Ya tienes una categoría con ese nombre')
    }
    throw error
  }
}
