export const SLUG_MIN = 3
export const SLUG_MAX = 60
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

const trimToLength = (slug: string, length: number) => slug.slice(0, length).replace(/-+$/, '')

/** «Café Ñandú» → «cafe-nandu». Con menos de 3 caracteres se completa con «-menu» (HU1). */
export function slugFromName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  if (slug.length < SLUG_MIN) {
    return slug ? `${slug}-menu` : 'menu'
  }
  return trimToLength(slug, SLUG_MAX)
}

/** «la-trattoria», 2 → «la-trattoria-2», recortando la base si hace falta para no pasar de 60. */
export function withSuffix(slug: string, number: number): string {
  const suffix = `-${number}`
  return trimToLength(slug, SLUG_MAX - suffix.length) + suffix
}

/** El primer slug libre: el propio nombre o, si está ocupado, el siguiente sufijo desde el 2. */
export function firstFreeSlug(slug: string, taken: Set<string>): string {
  let candidate = slug
  for (let number = 2; taken.has(candidate); number++) {
    candidate = withSuffix(slug, number)
  }
  return candidate
}
