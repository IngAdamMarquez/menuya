interface RestaurantHeaderProps {
  name: string
  tagline: string | null
  /** En su propia página, el nombre es el título. */
  as?: 'h1' | 'p'
}

/**
 * La cabecera del menú. El color del restaurante (`--brand`) solo decora: puede ser cualquiera, y un
 * texto encima no siempre se leería.
 */
export function RestaurantHeader({ name, tagline, as: Name = 'p' }: RestaurantHeaderProps) {
  return (
    <div className="bg-card text-center">
      <div className="h-20 bg-brand" />
      <div className="-mt-9 space-y-1 px-4 pb-6">
        <div
          aria-hidden="true"
          className="mx-auto flex size-18 items-center justify-center rounded-full border-4 border-card bg-muted text-2xl font-extrabold"
        >
          {name.trim().charAt(0).toUpperCase()}
        </div>
        <Name className="pt-1 text-lg font-bold break-words">{name}</Name>
        <p className="text-sm break-words text-muted-foreground">{tagline}</p>
      </div>
    </div>
  )
}
