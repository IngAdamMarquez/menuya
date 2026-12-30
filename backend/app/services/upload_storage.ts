import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

/** Las cartas subidas, en una carpeta que nunca se sirve al público. */

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
}

export function uploadPath(storagePath: string): string {
  return resolve(app.makePath(), env.get('UPLOADS_DIR') ?? 'storage/cartas', storagePath)
}

/** Guarda el archivo con un nombre aleatorio y lo devuelve. */
export async function saveUpload(contents: Buffer, mimeType: string): Promise<string> {
  const storagePath = `${randomUUID()}.${EXTENSIONS[mimeType]}`
  const path = uploadPath(storagePath)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, contents)
  return storagePath
}

export async function deleteUpload(storagePath: string): Promise<void> {
  await rm(uploadPath(storagePath), { force: true })
}
