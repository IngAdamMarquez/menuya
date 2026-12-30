import { ApiError } from '#exceptions/api_error'
import type { HttpRequest } from '@adonisjs/core/http'
import { fileTypeFromBuffer } from 'file-type'
import { PDFDocument } from 'pdf-lib'

/** Los archivos de una carta tal como llegan: de 1 a 3 fotos, o un PDF (readme, sección 4). */

const MB = 1024 * 1024
const MAX_FILE_BYTES = 10 * MB
const MAX_PHOTOS = 3
const MAX_PDF_PAGES = 10
/** Margen para señalar qué archivo se pasa de tamaño en vez de cortar la petición entera. */
const MAX_REQUEST = '45mb'

const PDF = 'application/pdf'
const PHOTOS = ['image/jpeg', 'image/png', 'image/webp']

export interface MenuFile {
  contents: Buffer
  mimeType: string
}

/** `contents` es null si el archivo se pasó de tamaño: no se guarda en memoria. */
interface Upload {
  contents: Buffer | null
}

interface FileError {
  field: string
  message: string
}

/**
 * Lee los archivos de la petición. Esta ruta no usa la lectura automática del framework, que los
 * escribiría en disco antes de comprobar la sesión (ver config/bodyparser.ts).
 */
export async function readMenuFiles(request: HttpRequest): Promise<MenuFile[]> {
  const uploads: Upload[] = []
  // Solo existe si la petición trae archivos.
  if (request.bodyType === 'multipart') {
    request.multipart.onFile('files', { deferValidations: true }, async (part, reporter) => {
      const upload: Upload = { contents: null }
      uploads.push(upload)

      let chunks: Buffer[] = []
      let size = 0
      for await (const chunk of part) {
        await reporter(chunk)
        size += chunk.length
        if (size <= MAX_FILE_BYTES) chunks.push(chunk)
        else chunks = []
      }
      if (size <= MAX_FILE_BYTES) upload.contents = Buffer.concat(chunks)
    })
    await request.multipart.process({ limit: MAX_REQUEST })
  }
  return checkFiles(uploads)
}

async function checkFiles(uploads: Upload[]): Promise<MenuFile[]> {
  if (uploads.length === 0) {
    throw invalidFiles([{ field: 'files', message: 'Sube al menos una foto o un PDF' }])
  }
  if (uploads.length > MAX_PHOTOS) {
    throw invalidFiles([{ field: 'files', message: `Sube como máximo ${MAX_PHOTOS} fotos` }])
  }

  const files: MenuFile[] = []
  const errors: FileError[] = []
  for (const [index, upload] of uploads.entries()) {
    const file = await checkFile(upload)
    if (typeof file === 'string') errors.push({ field: `files.${index}`, message: file })
    else files.push(file)
  }
  if (errors.length > 0) throw invalidFiles(errors)

  if (files.length > 1 && files.some(({ mimeType }) => mimeType === PDF)) {
    throw invalidFiles([{ field: 'files', message: 'Sube un solo PDF, sin fotos' }])
  }
  return files
}

/** El archivo con su tipo real, o el mensaje de por qué no vale. */
async function checkFile({ contents }: Upload): Promise<MenuFile | string> {
  if (!contents) return 'El archivo pesa más de 10 MB'

  // Por su contenido: el nombre y el tipo que declara el navegador se pueden falsear.
  const type = await fileTypeFromBuffer(contents)
  const mimeType = type?.mime ?? ''
  if (mimeType === PDF) return (await pdfProblem(contents)) ?? { contents, mimeType }
  if (PHOTOS.includes(mimeType)) return { contents, mimeType }
  return 'Solo se aceptan fotos JPG, PNG o WebP, o un PDF'
}

async function pdfProblem(contents: Buffer): Promise<string | null> {
  try {
    const document = await PDFDocument.load(contents, { updateMetadata: false })
    return document.getPageCount() > MAX_PDF_PAGES
      ? `El PDF tiene más de ${MAX_PDF_PAGES} páginas`
      : null
  } catch {
    // Dañado o protegido con contraseña.
    return 'No se puede abrir este PDF'
  }
}

function invalidFiles(details: FileError[]) {
  return new ApiError(422, 'invalid_files', 'Revisa los archivos señalados', { details })
}
