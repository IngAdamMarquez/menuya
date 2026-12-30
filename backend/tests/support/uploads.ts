import { PDFDocument } from 'pdf-lib'
import sharp from 'sharp'

export const MB = 1024 * 1024

export interface Upload {
  contents: Buffer
  filename: string
  contentType: string
}

type ImageFormat = 'jpeg' | 'png' | 'webp'

/** Una foto válida; con `bytes` se rellena por detrás hasta pesar justo eso, como una del celular. */
export async function photo(
  options: { format?: ImageFormat; bytes?: number } = {}
): Promise<Upload> {
  const format = options.format ?? 'jpeg'
  const image = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#c33' } })
    .toFormat(format)
    .toBuffer()
  const padding = Buffer.alloc(Math.max(0, (options.bytes ?? 0) - image.length))
  return {
    contents: Buffer.concat([image, padding]),
    filename: `carta.${format}`,
    contentType: `image/${format}`,
  }
}

export async function pdf(pages: number): Promise<Upload> {
  const document = await PDFDocument.create()
  for (let page = 0; page < pages; page++) document.addPage()
  return {
    contents: Buffer.from(await document.save()),
    filename: 'carta.pdf',
    contentType: 'application/pdf',
  }
}

export function brokenPdf(): Upload {
  return {
    contents: Buffer.from('%PDF-1.7\nesto no es un PDF'),
    filename: 'carta.pdf',
    contentType: 'application/pdf',
  }
}

/** Un programa de Windows que dice ser una foto. */
export function disguisedProgram(): Upload {
  return {
    contents: Buffer.concat([Buffer.from('MZ'), Buffer.alloc(500)]),
    filename: 'carta.jpg',
    contentType: 'image/jpeg',
  }
}

export function emptyFile(): Upload {
  return { contents: Buffer.alloc(0), filename: 'carta.jpg', contentType: 'image/jpeg' }
}
