import type { FormEvent } from 'react'
import { register } from '@/api/account'
import { AuthPage } from '@/components/auth-page'
import { ErrorAlert } from '@/components/error-alert'
import { SubmitButton } from '@/components/submit-button'
import { TextField } from '@/components/text-field'
import { TextLink } from '@/components/text-link'
import { FieldGroup } from '@/components/ui/field'
import { useSession } from '@/features/session/session-context'
import { useSubmit } from '@/features/session/use-submit'

export function RegistroPage() {
  const { signIn } = useSession()
  const { submit, pending, message, fields, formRef } = useSubmit()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '')
    submit(async () => {
      const { restaurant } = await register({
        fullName: value('fullName'),
        restaurantName: value('restaurantName'),
        email: value('email'),
        password: value('password'),
      })
      signIn(restaurant)
    })
  }

  return (
    <AuthPage
      title="Crea tu menú digital"
      description="Empieza con tu cuenta y el nombre de tu restaurante."
      footer={
        <p>
          ¿Ya tienes cuenta? <TextLink to="/entrar">Entra</TextLink>
        </p>
      }
    >
      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          <TextField
            label="Tu nombre"
            name="fullName"
            autoComplete="name"
            error={fields.fullName}
          />
          <TextField
            label="Nombre del restaurante"
            name="restaurantName"
            autoComplete="organization"
            error={fields.restaurantName}
          />
          <TextField
            label="Correo"
            name="email"
            type="email"
            autoComplete="email"
            error={fields.email}
          />
          <TextField
            label="Contraseña"
            name="password"
            type="password"
            autoComplete="new-password"
            hint={!fields.password && 'Mínimo 8 caracteres'}
            error={fields.password}
          />
          <ErrorAlert message={message} />
          <SubmitButton pending={pending}>Crear mi cuenta</SubmitButton>
        </FieldGroup>
      </form>
    </AuthPage>
  )
}
