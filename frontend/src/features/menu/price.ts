const PRICE = /^(-?)\$?\s*(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{0,2}))?$/

/**
 * Pasa a centavos lo que escribió el dueño. Vacío es `null`, y lo que no se entiende se devuelve tal
 * cual: el servidor lo rechaza y dice por qué. Trabaja con texto para no arrastrar decimales inexactos.
 */
export function parsePrice(text: string): number | string | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  const match = PRICE.exec(trimmed)
  if (!match) return text

  const [, sign, pesos, cents = ''] = match
  return Number(sign + pesos.replaceAll(',', '') + cents.padEnd(2, '0'))
}

/** «185» o «185.50»: los centavos solo se escriben si los hay. */
export function formatAmount(priceCents: number): string {
  const digits = priceCents % 100 === 0 ? 0 : 2
  return (priceCents / 100).toLocaleString('es-MX', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export const formatPrice = (priceCents: number) => `$${formatAmount(priceCents)}`
