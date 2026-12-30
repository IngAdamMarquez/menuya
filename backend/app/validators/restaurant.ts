import { SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from '#services/slug'
import { messages } from '#validators/messages'
import vine from '@vinejs/vine'

export const updateRestaurantValidator = vine.create({
  name: vine.string().trim().minLength(1).maxLength(120).optional(),
  // Vacía o null: se quita la frase.
  tagline: vine
    .string()
    .trim()
    .maxLength(160)
    .transform((tagline) => tagline || null)
    .nullable()
    .optional(),
  primaryColor: vine
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  slug: vine.string().minLength(SLUG_MIN).maxLength(SLUG_MAX).regex(SLUG_PATTERN).optional(),
})

updateRestaurantValidator.messagesProvider = messages({
  'name.minLength': 'Escribe el nombre de tu restaurante',
  'primaryColor.regex': 'Elige un color con el formato #RRGGBB',
  'slug.regex': 'Usa solo minúsculas sin acentos, números y guiones entre palabras',
})
