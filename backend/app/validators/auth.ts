import { messages } from '#validators/messages'
import vine from '@vinejs/vine'

const email = () => vine.string().trim().toLowerCase().maxLength(254)

export const registerValidator = vine.create({
  email: email().email(),
  password: vine.string().minLength(8).maxLength(128),
  fullName: vine.string().trim().minLength(1).maxLength(120),
  restaurantName: vine.string().trim().minLength(1).maxLength(120),
})

registerValidator.messagesProvider = messages({
  'fullName.minLength': 'Escribe tu nombre',
  'restaurantName.minLength': 'Escribe el nombre de tu restaurante',
})

/** Sin comprobar el formato: cualquier dato incorrecto recibe el mismo error genérico. */
export const loginValidator = vine.create({
  email: email(),
  password: vine.string(),
})
