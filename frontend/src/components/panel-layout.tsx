import { Camera, QrCode, Store, Utensils, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { toast } from 'sonner'
import { logOut } from '@/api/account'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/session/session-context'
import { Logo } from './logo'

export function PanelLayout() {
  const { forget } = useSession()
  const [leaving, setLeaving] = useState(false)

  async function handleLogOut() {
    setLeaving(true)
    try {
      await logOut()
      forget()
    } catch (error) {
      if (error instanceof ApiError && error.code === 'unauthenticated') return forget()
      // Decir que salió sin haberlo hecho dejaría la cuenta abierta en un equipo compartido.
      toast.error(error instanceof ApiError ? error.message : 'No pudimos cerrar la sesión')
      setLeaving(false)
    }
  }

  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Logo />
          <Button variant="outline" className="h-11 px-4" disabled={leaving} onClick={handleLogOut}>
            Salir
          </Button>
        </div>
        <nav aria-label="Panel" className="mx-auto flex max-w-5xl sm:px-2">
          <PanelLink to="/panel" icon={Store}>
            Mi restaurante
          </PanelLink>
          <PanelLink to="/panel/menu" icon={Utensils}>
            Mi menú
          </PanelLink>
          <PanelLink to="/panel/cargar" icon={Camera}>
            Cargar carta
          </PanelLink>
          <PanelLink to="/panel/compartir" icon={QrCode}>
            Compartir
          </PanelLink>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <Outlet />
      </main>
    </>
  )
}

interface PanelLinkProps {
  to: string
  icon: LucideIcon
  children: string
}

/** En el celular, el icono va encima del nombre: en una sola fila no caben las cuatro secciones. */
function PanelLink({ to, icon: Icon, children }: PanelLinkProps) {
  return (
    <NavLink
      to={to}
      // «Cargar carta» sigue marcada al revisar el borrador, que cuelga de ella.
      end={to === '/panel'}
      className="flex h-14 flex-1 flex-col items-center justify-center gap-1 border-b-2 border-transparent text-xs font-medium whitespace-nowrap sm:h-11 sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
    >
      <Icon aria-hidden="true" className="size-5 sm:size-4" />
      {children}
    </NavLink>
  )
}
