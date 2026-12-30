import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

/** Lado del PNG en puntos: da para unos 8 cm impresos con nitidez. */
const SIZE = 1024

/** El QR de un texto, como imagen PNG lista para enseñar y descargar. */
export function useQr(text: string): string | null {
  const [image, setImage] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    QRCode.toDataURL(text, { width: SIZE }).then((dataUrl) => {
      if (current) setImage(dataUrl)
    })
    return () => {
      current = false
    }
  }, [text])

  return image
}
