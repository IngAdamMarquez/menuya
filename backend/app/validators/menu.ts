import { messages } from '#validators/messages'
import vine from '@vinejs/vine'
import type { FieldContext } from '@vinejs/vine/types'

/** $999,999.99: frena errores de dedo antes de que el número deje de caber en la base. */
const MAX_PRICE_CENTS = 99_999_999

/** Al editar, un campo ausente no cambia; uno vacío es un error, no «sin cambios». */
const sentEmpty = (field: FieldContext) => field.value === null

const categoryName = () => vine.string().trim().minLength(1).maxLength(60)

const dishName = () => vine.string().trim().minLength(1).maxLength(120)

const priceCents = () => vine.number({ strict: true }).min(0).max(MAX_PRICE_CENTS).withoutDecimals()

const description = () =>
  vine
    .string()
    .trim()
    .maxLength(500)
    .transform((text) => text || null)
    .nullable()
    .optional()

export const categoryValidator = vine.create({ name: categoryName() })

const CATEGORY_MESSAGES = {
  'name.required': 'Escribe el nombre de la categoría',
  'name.minLength': 'Escribe el nombre de la categoría',
}
categoryValidator.messagesProvider = messages(CATEGORY_MESSAGES)

const DISH_MESSAGES = {
  'name.required': 'Escribe el nombre del platillo',
  'name.minLength': 'Escribe el nombre del platillo',
  'priceCents.required': 'El precio es obligatorio',
  'priceCents.number': 'Escribe el precio con números',
  'priceCents.min': 'El precio no puede ser negativo',
  'priceCents.max': 'El precio máximo es $999,999.99',
  'priceCents.withoutDecimals': 'Usa como máximo dos decimales',
}

const dishMessages = messages({
  'categoryId.required': 'Elige una categoría de tu menú',
  'categoryId.number': 'Elige una categoría de tu menú',
  'categoryId.range': 'Elige una categoría de tu menú',
  'categoryId.withoutDecimals': 'Elige una categoría de tu menú',
  ...DISH_MESSAGES,
})

export const createDishValidator = vine.create({
  categoryId: vine.number({ strict: true }).range([1, Number.MAX_SAFE_INTEGER]).withoutDecimals(),
  name: dishName(),
  description: description(),
  priceCents: priceCents(),
})
createDishValidator.messagesProvider = dishMessages

export const updateDishValidator = vine.create({
  name: dishName().optional().requiredWhen(sentEmpty),
  description: description(),
  priceCents: priceCents().optional().requiredWhen(sentEmpty),
  isAvailable: vine.boolean({ strict: true }).optional(),
})
updateDishValidator.messagesProvider = dishMessages

/** El borrador ya revisado: el menú completo, con todos sus precios. */
export const confirmedMenuValidator = vine.create({
  categories: vine
    .array(
      vine.object({
        name: categoryName(),
        dishes: vine
          .array(
            vine.object({
              name: dishName(),
              description: description(),
              priceCents: priceCents(),
            })
          )
          .minLength(1),
      })
    )
    .minLength(1),
})
confirmedMenuValidator.messagesProvider = messages({
  'categories.required': 'Tu menú necesita al menos un platillo',
  'categories.array.minLength': 'Tu menú necesita al menos un platillo',
  'categories.*.dishes.required': 'Agrega un platillo a esta categoría o quítala',
  'categories.*.dishes.array.minLength': 'Agrega un platillo a esta categoría o quítala',
  ...inEach('categories.*', CATEGORY_MESSAGES),
  ...inEach('categories.*.dishes.*', DISH_MESSAGES),
})

/** Los mismos mensajes, para los campos que van dentro de una lista. */
function inEach(path: string, own: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(own).map(([key, message]) => [`${path}.${key}`, message])
  )
}
