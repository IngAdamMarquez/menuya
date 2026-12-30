import css from './index.css?raw'
import { contrast, over } from './test/colors'

/** MY-FE-00 · Los colores salen solo de los tokens de index.css, y los textos se leen bien. */

function token(name: string): string {
  const value = css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6});`))?.[1]
  if (!value) throw new Error(`Falta el token --${name}, con el formato #RRGGBB`)
  return value
}

describe('MY-FE-00 · tokens', () => {
  test('la marca por defecto es el naranja de MenuYa, el mismo que pone la base de datos', () => {
    expect(token('brand')).toBe('#FF6B35')
  })

  // 4.5 es el mínimo recomendado (WCAG AA) para textos de tamaño normal.
  test.each([
    ['foreground', 'background'],
    ['card-foreground', 'card'],
    ['popover-foreground', 'popover'],
    ['primary-foreground', 'primary'],
    ['secondary-foreground', 'secondary'],
    ['accent-foreground', 'accent'],
    ['muted-foreground', 'background'],
    ['muted-foreground', 'muted'],
    ['warning-foreground', 'warning'],
    ['success-foreground', 'success'],
    ['destructive', 'background'],
    ['destructive', 'warning'],
    ['link', 'background'],
  ])('el texto %s se lee bien sobre %s', (text, background) => {
    expect(contrast(token(text), token(background))).toBeGreaterThanOrEqual(4.5)
  })

  // shadcn pinta el botón de borrar con el propio rojo aclarado: al 10 %, y al 20 % bajo el ratón.
  test.each([0.1, 0.2])('el botón de borrar se lee bien con el fondo al %d', (opacity) => {
    const red = token('destructive')
    const footer = over(token('muted'), 0.5, token('popover'))

    expect(contrast(red, over(red, opacity, footer))).toBeGreaterThanOrEqual(4.5)
  })

  test.each(['warning', 'warning-foreground', 'success', 'success-foreground', 'brand', 'link'])(
    'el token %s se puede usar como clase de Tailwind',
    (name) => {
      expect(css).toContain(`--color-${name}: var(--${name});`)
    },
  )
})

// Todo el código propio, sin los datos de los tests; components/ui viene de shadcn y no se edita.
const sources = import.meta.glob(['./**/*.{ts,tsx,css}', '!./components/ui/**', '!./**/*.test.*', '!./test/**', '!./index.css'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const RAW_COLOR = new RegExp(
  [
    `#[0-9a-fA-F]{3,8}\\b`,
    `\\b(rgba?|hsla?|oklch|oklab)\\(`,
    `-(${PALETTE})-\\d{2,3}\\b`,
    `\\b(bg|text|border|ring|fill|stroke|from|to|via)-(white|black)\\b`,
  ].join('|'),
)

describe('MY-FE-00 · ningún color a pelo', () => {
  test.each(['color: #fff', 'rgba(0, 0, 0, 0.5)', 'bg-orange-500', 'hover:text-white'])(
    'la regla detecta «%s»',
    (code) => {
      expect(code).toMatch(RAW_COLOR)
    },
  )

  test.each(['bg-primary', 'text-muted-foreground', 'var(--brand)', 'border-warning'])(
    'la regla deja pasar «%s»',
    (code) => {
      expect(code).not.toMatch(RAW_COLOR)
    },
  )

  test('no hay colores escritos a mano fuera de los tokens', () => {
    const found = Object.entries(sources).flatMap(([file, code]) =>
      code
        .split('\n')
        .map((line, index) => ({ line, place: `${file}:${index + 1}` }))
        .filter(({ line }) => RAW_COLOR.test(line))
        .map(({ line, place }) => `${place} ${line.trim()}`),
    )

    expect(Object.keys(sources).length).toBeGreaterThan(0)
    expect(found).toEqual([])
  })
})
