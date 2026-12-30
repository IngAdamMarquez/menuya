import type { CSSProperties } from 'react'
import { RestaurantHeader } from './restaurant-header'

interface MenuPreviewProps {
  name: string
  tagline: string
  primaryColor: string
}

/** Cómo verá el comensal la cabecera del menú, con el color del restaurante. */
export function MenuPreview({ name, tagline, primaryColor }: MenuPreviewProps) {
  return (
    <section
      aria-label="Así se verá tu menú"
      style={{ '--brand': primaryColor } as CSSProperties}
      className="overflow-hidden rounded-xl border"
    >
      <RestaurantHeader name={name} tagline={tagline} />
    </section>
  )
}
