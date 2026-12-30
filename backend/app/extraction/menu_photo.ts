import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

/**
 * Lo que aprovecha el modelo de cada imagen, según la guía de visión de Claude: 2576 px de lado y
 * 4784 cuadros de 28 × 28 px. Lo que pase de ahí se reduce al llegar, así que solo cuesta tiempo.
 */
const MAX_EDGE = 2576
const MAX_TILES = 4784
const TILE = 28

const tiles = (width: number, height: number) => Math.ceil(width / TILE) * Math.ceil(height / TILE)

/** El tamaño mayor, con la misma proporción, que cabe en los dos topes. Nunca agranda. */
function fit(width: number, height: number) {
  const scale = Math.min(
    1,
    MAX_EDGE / Math.max(width, height),
    Math.sqrt((MAX_TILES * TILE * TILE) / (width * height))
  )
  const scaled = { width: Math.floor(width * scale), height: Math.floor(height * scale) }
  while (tiles(scaled.width, scaled.height) > MAX_TILES) {
    scaled.width--
    scaled.height = Math.floor((scaled.width * height) / width)
  }
  return { width: Math.max(1, scaled.width), height: Math.max(1, scaled.height) }
}

/** Prepara una foto para la IA: derecha, sobre blanco y sin píxeles de más. Devuelve un JPEG. */
export async function prepareMenuPhoto(path: string): Promise<Buffer> {
  // Desde memoria: con la ruta, sharp deja el archivo abierto y en Windows no se puede borrar.
  const image = sharp(await readFile(path))
  const { autoOrient } = await image.metadata()
  return image
    .autoOrient()
    .resize(fit(autoOrient.width, autoOrient.height))
    .flatten({ background: 'white' })
    .jpeg({ quality: 85 })
    .toBuffer()
}
