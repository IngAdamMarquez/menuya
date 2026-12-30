import { SimpleMessagesProvider } from '@vinejs/vine'

/** Los mensajes llegan tal cual a la pantalla del dueño, junto a cada campo. */
const COMMON = {
  required: 'Este campo es obligatorio',
  string: 'Escribe un texto',
  email: 'Escribe un correo válido',
  minLength: 'Usa al menos {{ min }} caracteres',
  maxLength: 'Usa como máximo {{ max }} caracteres',
  regex: 'El formato no es válido',
  boolean: 'Elige una de las dos opciones',
}

/** Los mensajes comunes más los de un formulario: el mismo campo `name` no se llama igual en todos. */
export function messages(own: Record<string, string> = {}) {
  return new SimpleMessagesProvider({ ...COMMON, ...own })
}
