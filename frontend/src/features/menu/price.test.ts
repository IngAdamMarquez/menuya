import { formatPrice, parsePrice } from './price'

/** MY-FE-03 · El dueño escribe pesos; la API habla en centavos enteros. */

describe('MY-FE-03 · precios', () => {
  test.each([
    ['185', 18500],
    ['185.5', 18550],
    ['185.50', 18550],
    ['$1,250.00', 125000],
    // A medio escribir: camino de «185.50» no hay que dar un error.
    ['185.', 18500],
    [' 40 ', 4000],
    ['0', 0],
    // En coma flotante, 1.15 × 100 da 114.99999999999999.
    ['1.15', 115],
  ])('«%s» son %i centavos', (text, cents) => {
    expect(parsePrice(text)).toBe(cents)
  })

  test('vacío es que falta el precio', () => {
    expect(parsePrice('  ')).toBeNull()
  })

  // Quien decide si un precio vale es el servidor: aquí no se arregla ni se redondea nada.
  test.each(['abc', '185,50', '1.2.3', '185.505'])('«%s» no se convierte en otro precio', (text) => {
    expect(parsePrice(text)).toBe(text)
  })

  test('un negativo llega negativo, para que el servidor lo rechace', () => {
    expect(parsePrice('-5')).toBe(-500)
  })

  test.each([
    [18500, '$185'],
    [18550, '$185.50'],
    [125000, '$1,250'],
    [0, '$0'],
  ])('%i centavos se leen «%s»', (cents, text) => {
    expect(formatPrice(cents)).toBe(text)
  })
})
