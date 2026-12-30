import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { publishMenu, type Restaurant } from '@/api/account'
import { ErrorAlert } from '@/components/error-alert'
import { SubmitButton } from '@/components/submit-button'
import { TextLink } from '@/components/text-link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { menuUrl } from '@/features/restaurant/menu-url'
import { useSubmit } from '@/features/session/use-submit'

interface UnpublishedMenuProps {
  restaurant: Restaurant
  onChange: (restaurant: Restaurant) => void
}

/** Lo que se ve antes de publicar por primera vez y mientras el menú está retirado. */
export function UnpublishedMenu({ restaurant, onChange }: UnpublishedMenuProps) {
  const { submit, pending, message } = useSubmit()
  // La dirección se fija al publicar: si ya lo está, este menú se publicó antes.
  const withdrawn = restaurant.isSlugLocked
  const empty = restaurant.dishCount === 0

  function handlePublish(event: FormEvent) {
    event.preventDefault()
    submit(async () => {
      onChange(await publishMenu())
      toast.success('Tu menú ya está publicado')
    })
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <Badge
          variant="secondary"
          className={withdrawn ? 'bg-warning text-warning-foreground' : undefined}
        >
          {withdrawn ? 'Retirado' : 'Sin publicar'}
        </Badge>
        {empty ? (
          <>
            <Intro title="Tu menú está vacío">
              Agrega al menos un platillo para poder publicarlo.
            </Intro>
            <Button asChild className="h-11 w-full text-base">
              <Link to="/panel/menu">Ir a Mi menú</Link>
            </Button>
          </>
        ) : (
          <form onSubmit={handlePublish} className="space-y-4">
            {withdrawn ? (
              <Intro title="Tu menú no se está mostrando">
                Al volver a publicarlo, funcionarán otra vez la misma liga y los QR que ya
                imprimiste.
              </Intro>
            ) : (
              <Intro title="Publica tu menú para compartirlo">
                Tendrás una liga para mandar por WhatsApp y un código QR para tus mesas.
              </Intro>
            )}
            <div className="rounded-lg bg-muted px-3 py-2.5">
              <p className="text-muted-foreground">{withdrawn ? 'Tu liga' : 'Tu liga será'}</p>
              <p className="text-base font-semibold wrap-anywhere">{menuUrl(restaurant.slug)}</p>
            </div>
            {!withdrawn && (
              <p>
                <strong>Revísala bien:</strong> al publicar queda fija, para que tus QR impresos no
                dejen de servir. <TextLink to="/panel">Cambiarla</TextLink>
              </p>
            )}
            <ErrorAlert message={message} />
            <SubmitButton pending={pending}>
              {withdrawn ? 'Volver a publicar' : 'Publicar mi menú'}
            </SubmitButton>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

function Intro({ title, children }: { title: string; children: string }) {
  return (
    <div className="space-y-1">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="text-base text-muted-foreground">{children}</p>
    </div>
  )
}
