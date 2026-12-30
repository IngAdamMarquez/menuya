import { Copy, Download, ExternalLink, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { unpublishMenu, type Restaurant } from '@/api/account'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ErrorAlert } from '@/components/error-alert'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { menuUrl } from '@/features/restaurant/menu-url'
import { useQr } from './use-qr'

interface PublishedMenuProps {
  restaurant: Restaurant
  onChange: (restaurant: Restaurant) => void
}

export function PublishedMenu({ restaurant, onChange }: PublishedMenuProps) {
  const url = menuUrl(restaurant.slug)
  const qr = useQr(url)
  const [copyError, setCopyError] = useState<string | null>(null)
  const [withdrawing, setWithdrawing] = useState(false)

  async function handleCopy() {
    setCopyError(null)
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Liga copiada')
    } catch {
      // Fijo en la pantalla: un aviso flotante podría tapar la liga, y se iría antes de copiarla.
      setCopyError('No pudimos copiarla. Mantén presionada la liga y elige «Copiar»')
    }
  }

  return (
    <>
      {restaurant.dishCount === 0 && (
        <Alert className="border-transparent bg-warning text-warning-foreground">
          <TriangleAlert />
          <AlertTitle>
            Tu menú se está mostrando vacío. Agrega platillos, o retíralo mientras tanto.
          </AlertTitle>
        </Alert>
      )}
      <div className="grid items-start gap-6 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-4">
            <Badge variant="secondary" className="bg-success text-success-foreground">
              Publicado
            </Badge>
            <h2 className="text-lg font-bold">Tu liga</h2>
            {/* Un toque la selecciona entera, por si hay que copiarla a mano. */}
            <p className="rounded-lg bg-muted px-3 py-2.5 text-base font-semibold wrap-anywhere select-all">
              {url}
            </p>
            <Button className="h-11 w-full text-base" onClick={handleCopy}>
              <Copy />
              Copiar liga
            </Button>
            <ErrorAlert message={copyError} />
            <Button asChild variant="outline" className="h-11 w-full">
              <a href={url} target="_blank" rel="noreferrer">
                <ExternalLink />
                Ver mi menú
              </a>
            </Button>
          </CardContent>
        </Card>
        <Card className="md:row-span-2">
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold">Tu código QR</h2>
              <p className="text-muted-foreground">
                Imprímelo y ponlo en tus mesas. Aunque cambies precios o platillos, sigue siendo el
                mismo.
              </p>
            </div>
            <div className="mx-auto flex size-52 items-center justify-center">
              {qr ? (
                <img src={qr} alt="Código QR de tu menú" />
              ) : (
                <Spinner aria-label="Dibujando tu QR" className="size-8" />
              )}
            </div>
            {qr && (
              <Button asChild variant="outline" className="h-11 w-full">
                <a href={qr} download={`qr-${restaurant.slug}.png`}>
                  <Download />
                  Descargar QR
                </a>
              </Button>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              ¿Cierras una temporada? Puedes dejar de mostrar tu menú sin borrar nada.
            </p>
            <Button
              variant="outline"
              className="h-11 w-full"
              onClick={() => setWithdrawing(true)}
            >
              Retirar mi menú
            </Button>
          </CardContent>
        </Card>
      </div>
      {withdrawing && (
        <ConfirmDialog
          title="¿Retirar tu menú?"
          action="Retirar"
          onConfirm={async () => {
            onChange(await unpublishMenu())
            toast.success('Tu menú ya no se muestra')
          }}
          onClose={() => setWithdrawing(false)}
        >
          Quien abra tu liga o escanee tu QR verá que el menú no está disponible. No se borra nada y
          puedes volver a publicarlo cuando quieras.
        </ConfirmDialog>
      )}
    </>
  )
}
