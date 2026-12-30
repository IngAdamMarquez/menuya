/** Contraste WCAG entre dos colores #RRGGBB: de 1 (iguales) a 21 (negro sobre blanco). */
export function contrast(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (lighter + 0.05) / (darker + 0.05)
}

function luminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** El color que se ve al poner `top` con esa opacidad (0 a 1) encima de `bottom`. */
export function over(top: string, opacity: number, bottom: string): string {
  const channel = (hex: string, start: number) => parseInt(hex.slice(start, start + 2), 16)
  return `#${[1, 3, 5]
    .map((start) => channel(top, start) * opacity + channel(bottom, start) * (1 - opacity))
    .map((value) => Math.round(value).toString(16).padStart(2, '0'))
    .join('')}`
}
