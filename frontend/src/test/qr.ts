import jsQR from 'jsqr'
import { PNG } from 'pngjs'

/** Lee un QR en PNG como lo haría la cámara de un celular: qué dice y cuánto mide. */
export function readQr(dataUrl: string) {
  const [type, contents] = dataUrl.split(',')
  if (type !== 'data:image/png;base64') throw new Error(`No es un PNG: ${type}`)
  const { data, width, height } = PNG.sync.read(Buffer.from(contents, 'base64'))
  return { text: jsQR(new Uint8ClampedArray(data), width, height)?.data, width }
}
