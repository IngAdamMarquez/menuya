import type { ReviewCategory } from './review'

/**
 * Las correcciones a medias, por si el celular recarga la página: el servidor solo conserva lo que
 * leyó la IA. Duran hasta que se confirma, se descarta o se cierra la pestaña.
 */
const keyOf = (importId: number) => `menuya:carta:${importId}`

export function savedReview(importId: number): ReviewCategory[] | null {
  const saved = sessionStorage.getItem(keyOf(importId))
  return saved && JSON.parse(saved)
}

export const saveReview = (importId: number, categories: ReviewCategory[]) =>
  sessionStorage.setItem(keyOf(importId), JSON.stringify(categories))

export const forgetReview = (importId: number) => sessionStorage.removeItem(keyOf(importId))
