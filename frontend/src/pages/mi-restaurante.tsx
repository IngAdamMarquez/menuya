import { useState, type FormEvent } from 'react'
import { updateRestaurant } from '@/api/account'
import { ErrorAlert } from '@/components/error-alert'
import { SubmitButton } from '@/components/submit-button'
import { TextField } from '@/components/text-field'
import { Card, CardContent } from '@/components/ui/card'
import { FieldGroup } from '@/components/ui/field'
import { MenuPreview } from '@/features/restaurant/menu-preview'
import { menuUrl } from '@/features/restaurant/menu-url'
import { useRestaurant, useSession } from '@/features/session/session-context'
import { useSubmit } from '@/features/session/use-submit'

export function MiRestaurantePage() {
  const restaurant = useRestaurant()
  const { signIn } = useSession()
  const { submit, pending, message, fields, formRef } = useSubmit()
  const [saved, setSaved] = useState(false)
  const [form, setForm] = useState({
    name: restaurant.name,
    tagline: restaurant.tagline ?? '',
    primaryColor: restaurant.primaryColor,
    slug: restaurant.slug,
  })

  function edit(field: keyof typeof form, value: string) {
    setSaved(false)
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)
    const { slug, ...editable } = form
    submit(async () => {
      signIn(await updateRestaurant(restaurant.isSlugLocked ? editable : { ...editable, slug }))
      setSaved(true)
    })
  }

  return (
    <>
      <title>Mi restaurante · MenuYa</title>
      <h1 className="text-2xl font-bold">Mi restaurante</h1>
      <div className="grid items-start gap-6 md:grid-cols-[1fr_20rem]">
        <Card>
          <CardContent>
            <form ref={formRef} onSubmit={handleSubmit} noValidate>
              <FieldGroup>
                <TextField
                  label="Nombre del restaurante"
                  value={form.name}
                  onChange={(event) => edit('name', event.target.value)}
                  error={fields.name}
                />
                <TextField
                  label="Frase corta"
                  value={form.tagline}
                  onChange={(event) => edit('tagline', event.target.value)}
                  hint="Opcional. Por ejemplo: Cocina italiana · Lun–Dom 1pm–10pm"
                  error={fields.tagline}
                />
                <TextField
                  label="Color principal"
                  type="color"
                  className="h-11 max-w-24 cursor-pointer p-1"
                  value={form.primaryColor}
                  onChange={(event) => edit('primaryColor', event.target.value)}
                  error={fields.primaryColor}
                />
                <TextField
                  label="Dirección de tu menú"
                  value={form.slug}
                  onChange={(event) => edit('slug', event.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={restaurant.isSlugLocked}
                  hint={
                    <>
                      <span className="block break-all">{menuUrl(form.slug)}</span>
                      {restaurant.isSlugLocked
                        ? 'Ya no se puede cambiar: los códigos QR impresos dejarían de funcionar.'
                        : 'Podrás cambiarla hasta que publiques tu menú por primera vez.'}
                    </>
                  }
                  error={fields.slug}
                />
                <ErrorAlert message={message} />
                <SubmitButton pending={pending}>Guardar cambios</SubmitButton>
                <p role="status" className="text-center text-sm font-medium empty:hidden">
                  {saved && 'Cambios guardados'}
                </p>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        <div className="space-y-2">
          <p aria-hidden="true" className="text-sm font-medium text-muted-foreground">
            Así se verá tu menú
          </p>
          <MenuPreview {...form} />
        </div>
      </div>
    </>
  )
}
