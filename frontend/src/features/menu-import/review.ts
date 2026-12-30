import type { DishIssue, DraftDish, MenuDraft, ReviewedMenu } from '@/api/menu-imports'
import { formatAmount, parsePrice } from '@/features/menu/price'

/** El borrador mientras el dueño lo corrige, en el orden de la carta. */

export interface ReviewDish {
  key: string
  name: string
  description: string
  /** En pesos y tal como lo escribe el dueño: solo pasa a centavos al confirmar. */
  price: string
  /** Por qué conviene mirarlo. Vacío si la IA no dudó o el dueño ya dijo que está bien. */
  doubts: string[]
}

export interface ReviewCategory {
  key: string
  name: string
  dishes: ReviewDish[]
}

export type DishField = 'name' | 'description' | 'price'

const DOUBTS: Record<DishIssue, string> = {
  price_unreadable: 'No se leyó el precio',
  price_missing: 'No trae precio en la carta',
  name_unclear: 'El nombre no se lee bien',
  maybe_duplicate: 'Puede estar repetido',
}

function doubtsOf({ issues, confidence }: DraftDish): string[] {
  if (issues.length > 0) return issues.map((issue) => DOUBTS[issue])
  return confidence === 'low' ? ['Revisa que esté bien leído'] : []
}

export function startReview({ categories }: MenuDraft): ReviewCategory[] {
  return withDishes(
    categories.map((category, index) => ({
      key: `${index}`,
      name: category.name,
      dishes: category.dishes.map((dish, dishIndex) => ({
        key: `${index}-${dishIndex}`,
        name: dish.name,
        description: dish.description ?? '',
        price: dish.priceCents === null ? '' : formatAmount(dish.priceCents),
        doubts: doubtsOf(dish),
      })),
    })),
  )
}

/** Una categoría sin platillos no llega al menú, así que tampoco se enseña. */
const withDishes = (categories: ReviewCategory[]) =>
  categories.filter(({ dishes }) => dishes.length > 0)

export type ReviewAction =
  | { type: 'edit'; dish: string; field: DishField; value: string }
  /** El dueño ya lo miró: deja de estar entre los dudosos. */
  | { type: 'approve'; dish: string }
  | { type: 'remove'; dish: string }
  | { type: 'rename'; category: string; name: string }

export function reviewReducer(categories: ReviewCategory[], action: ReviewAction) {
  if (action.type === 'rename') {
    const { category: key, name } = action
    return categories.map((category) => (category.key === key ? { ...category, name } : category))
  }

  const change = (dish: ReviewDish): ReviewDish[] => {
    if (dish.key !== action.dish) return [dish]
    if (action.type === 'remove') return []
    if (action.type === 'approve') return [{ ...dish, doubts: [] }]
    return [{ ...dish, [action.field]: action.value }]
  }
  return withDishes(
    categories.map((category) => ({ ...category, dishes: category.dishes.flatMap(change) })),
  )
}

export const toMenu = (categories: ReviewCategory[]): ReviewedMenu => ({
  categories: categories.map(({ name, dishes }) => ({
    name,
    dishes: dishes.map((dish) => ({
      name: dish.name,
      description: dish.description,
      priceCents: parsePrice(dish.price),
    })),
  })),
})

/** Un campo que el servidor no aceptó. Vale mientras siga escrito lo mismo. */
export interface Rejection {
  key: string
  field: string
  value: string
  message: string
}

const PATH = /^categories\.(\d+)(?:\.dishes\.(\d+))?\.(name|description|priceCents)$/

/** Pasa «categories.0.dishes.2.priceCents» al platillo que ocupaba ese lugar al enviarlo. */
export function locate(errors: Record<string, string>, sent: ReviewCategory[]): Rejection[] {
  return Object.entries(errors).flatMap(([path, message]) => {
    const [, category, dish, field] = PATH.exec(path) ?? []
    if (!field) return []
    if (dish === undefined) {
      const { key, name } = sent[Number(category)]
      return [{ key, field, value: name, message }]
    }
    const target = sent[Number(category)].dishes[Number(dish)]
    const own = field === 'priceCents' ? 'price' : (field as DishField)
    return [{ key: target.key, field: own, value: target[own], message }]
  })
}

const rejected = (rejections: Rejection[], key: string, field: string, value: string) =>
  rejections.find((one) => one.key === key && one.field === field && one.value === value)?.message

/** Lo que impide confirmar, con las mismas palabras que el servidor. */
export function dishProblems(dish: ReviewDish, rejections: Rejection[]) {
  const problems: Partial<Record<DishField, string>> = {
    name: dish.name.trim() ? undefined : 'Escribe el nombre del platillo',
    price: priceProblem(dish.price),
  }
  for (const field of ['name', 'description', 'price'] as const) {
    problems[field] ??= rejected(rejections, dish.key, field, dish[field])
  }
  return problems
}

function priceProblem(text: string): string | undefined {
  const price = parsePrice(text)
  if (price === null) return 'El precio es obligatorio'
  if (typeof price === 'string') return 'Escribe el precio con números'
  return price < 0 ? 'El precio no puede ser negativo' : undefined
}

export const categoryProblem = ({ key, name }: ReviewCategory, rejections: Rejection[]) =>
  name.trim() ? rejected(rejections, key, 'name', name) : 'Escribe el nombre de la categoría'

/** Qué falta para poder confirmar, o `null` si ya se puede. */
export function whatIsMissing(categories: ReviewCategory[], rejections: Rejection[]) {
  if (categories.length === 0) return 'No queda ningún platillo'

  const dishes = categories
    .flatMap((category) => category.dishes)
    .filter((dish) => Object.values(dishProblems(dish, rejections)).some(Boolean)).length
  if (dishes > 0) return `Falta corregir ${dishes} ${dishes === 1 ? 'platillo' : 'platillos'}`

  const names = categories.filter((category) => categoryProblem(category, rejections)).length
  return names > 0
    ? `Falta el nombre de ${names} ${names === 1 ? 'categoría' : 'categorías'}`
    : null
}
