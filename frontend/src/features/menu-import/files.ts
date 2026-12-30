/** Qué archivos se pueden subir. El servidor lo vuelve a comprobar: esto solo ahorra la espera. */

const MB = 1024 * 1024
const MAX_FILE_BYTES = 10 * MB
const MAX_PHOTOS = 3

const PDF = 'application/pdf'
const PHOTOS = ['image/jpeg', 'image/png', 'image/webp']

/** Para el atributo `accept`. Al no incluir HEIC, el iPhone convierte sus fotos a JPG. */
export const ACCEPTED_PHOTOS = PHOTOS.join(',')
export const ACCEPTED_FILES = [...PHOTOS, PDF].join(',')

export const isPhoto = (file: File) => PHOTOS.includes(file.type)

/** Por qué no vale este archivo, o `null` si vale. */
export function fileProblem(file: File): string | null {
  if (!isPhoto(file) && file.type !== PDF) return 'Solo se aceptan fotos JPG, PNG o WebP, o un PDF'
  return file.size > MAX_FILE_BYTES ? 'El archivo pesa más de 10 MB' : null
}

/** Por qué no se pueden enviar juntos, o `null` si se puede. */
export function listProblem(files: File[]): string | null {
  if (files.length > 1 && files.some(({ type }) => type === PDF)) {
    return 'Sube un solo PDF, sin fotos'
  }
  return files.length > MAX_PHOTOS ? `Sube como máximo ${MAX_PHOTOS} fotos` : null
}

/** «3.2 MB», para reconocer de un vistazo la foto que pesa demasiado. */
export const formatSize = ({ size }: File) => `${Math.max(size / MB, 0.1).toFixed(1)} MB`
