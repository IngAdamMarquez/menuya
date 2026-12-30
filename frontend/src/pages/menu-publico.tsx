import { UtensilsCrossed } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useParams } from 'react-router'
import type { PublicMenu } from '@/api/public-menu'
import { LoadError } from '@/components/load-error'
import { Logo } from '@/components/logo'
import { Spinner } from '@/components/ui/spinner'
import { MenuBrowser } from '@/features/public-menu/menu-browser'
import { usePublicMenu } from '@/features/public-menu/use-public-menu'
import { RestaurantHeader } from '@/features/restaurant/restaurant-header'

/** Lo que abre el QR. Va fuera de la sesión: el comensal no tiene cuenta ni la necesita. */
export function MenuPublicoPage() {
  const { slug = '' } = useParams()
  const { state, retry } = usePublicMenu(slug)

  switch (state.status) {
    case 'loading':
      return (
        <main className="flex min-h-dvh items-center justify-center">
          <Spinner aria-label="Cargando el menú" className="size-8" />
        </main>
      )
    case 'failed':
      return (
        <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
          <LoadError message={state.message} onRetry={retry} />
        </main>
      )
    case 'unavailable':
      return <Unavailable />
    case 'ready':
      return <Menu menu={state.menu} />
  }
}

function Menu({ menu }: { menu: PublicMenu }) {
  return (
    <main
      style={{ '--brand': menu.primaryColor } as CSSProperties}
      className="mx-auto max-w-2xl pb-10"
    >
      <title>{`${menu.name} · Menú`}</title>
      <div className="border-b">
        <RestaurantHeader as="h1" name={menu.name} tagline={menu.tagline} />
      </div>
      {menu.categories.length > 0 ? (
        <MenuBrowser categories={menu.categories} />
      ) : (
        <p className="px-6 py-10 text-center text-muted-foreground">
          Este menú todavía no tiene platillos. Vuelve pronto.
        </p>
      )}
    </main>
  )
}

function Unavailable() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
      <title>Menú no disponible · MenuYa</title>
      <Logo />
      <UtensilsCrossed aria-hidden="true" className="mt-4 size-10" />
      <h1 className="text-2xl font-bold">Este menú no está disponible</h1>
      <p className="text-muted-foreground">
        Puede que el restaurante lo esté cambiando o que la liga esté incompleta. Pídele la carta a
        quien te atiende.
      </p>
    </main>
  )
}
