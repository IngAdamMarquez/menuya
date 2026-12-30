import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, beforeEach, vi } from 'vitest'

// jsdom no sabe dar una dirección a un archivo, y las miniaturas la necesitan.
URL.createObjectURL = () => 'blob:miniatura'
URL.revokeObjectURL = () => {}
// Ni seguir el dedo sobre un elemento, que es como se descartan las notificaciones.
Element.prototype.setPointerCapture = () => {}

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token-de-prueba; path=/'
})

afterEach(() => {
  cleanup()
  // Los avisos viven fuera de React: sin esto, el siguiente test vería los de este.
  toast.dismiss()
  sessionStorage.clear()
  vi.unstubAllGlobals()
})
