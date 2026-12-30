import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import { LoadError } from '@/components/load-error'
import { PanelLayout } from '@/components/panel-layout'
import { Toaster } from '@/components/ui/sonner'
import { Spinner } from '@/components/ui/spinner'
import { useSession } from '@/features/session/session-context'
import { SessionProvider } from '@/features/session/session-provider'
import { CargarCartaPage } from '@/pages/cargar-carta'
import { CompartirPage } from '@/pages/compartir'
import { EntrarPage } from '@/pages/entrar'
import { MenuPublicoPage } from '@/pages/menu-publico'
import { MiMenuPage } from '@/pages/mi-menu'
import { MiRestaurantePage } from '@/pages/mi-restaurante'
import { RegistroPage } from '@/pages/registro'
import { RevisarCartaPage } from '@/pages/revisar-carta'

/** Deja pasar solo con la sesión que pide la pantalla; si no, lleva a donde corresponde. */
function RequireSession({ signedIn }: { signedIn: boolean }) {
  const { state, retry } = useSession()

  if (state.status === 'loading') {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <Spinner aria-label="Cargando" className="size-8" />
      </main>
    )
  }
  if (state.status === 'offline') {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
        <LoadError message={state.message} onRetry={retry} />
      </main>
    )
  }
  if (signedIn !== (state.status === 'signed-in')) {
    return <Navigate to={signedIn ? '/entrar' : '/panel'} replace />
  }
  return <Outlet />
}

/** Todo lo del dueño comparte la sesión, que se consulta al servidor una vez. */
function OwnerArea() {
  return (
    <SessionProvider>
      <Outlet />
      <Toaster theme="light" position="top-center" />
    </SessionProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/m/:slug" element={<MenuPublicoPage />} />
        <Route element={<OwnerArea />}>
          <Route element={<RequireSession signedIn={false} />}>
            <Route path="/registro" element={<RegistroPage />} />
            <Route path="/entrar" element={<EntrarPage />} />
          </Route>
          <Route element={<RequireSession signedIn />}>
            <Route element={<PanelLayout />}>
              <Route path="/panel" element={<MiRestaurantePage />} />
              <Route path="/panel/menu" element={<MiMenuPage />} />
              <Route path="/panel/cargar" element={<CargarCartaPage />} />
              <Route path="/panel/cargar/:id" element={<RevisarCartaPage />} />
              <Route path="/panel/compartir" element={<CompartirPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/panel" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
