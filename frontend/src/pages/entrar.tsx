import type { FormEvent } from 'react'
import { logIn } from '@/api/account'
import { AuthPage } from '@/components/auth-page'
import { ErrorAlert } from '@/components/error-alert'
import { SubmitButton } from '@/components/submit-button'
import { TextField } from '@/components/text-field'
import { TextLink } from '@/components/text-link'
import { FieldGroup } from '@/components/ui/field'
import { useSession } from '@/features/session/session-context'
import { useSubmit } from '@/features/session/use-submit'

export function EntrarPage() {
  const { signIn } = useSession()
  const { submit, pending, message, fields, formRef } = useSubmit()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    submit(async () => {
      const { restaurant } = await logIn({
        email: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
      })
      signIn(restaurant)
    })
  }

  return (
    <AuthPage
      title="Entra a tu panel"
      description="Mantén tu menú al día desde el celular."
      footer={
        <p>
          ¿Aún no tienes cuenta? <TextLink to="/registro">Crea tu cuenta</TextLink>
        </p>
      }
    >
      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <FieldGroup>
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
            autoComplete="current-password"
            error={fields.password}
          />
          <ErrorAlert message={message} />
          <SubmitButton pending={pending}>Entrar</SubmitButton>
        </FieldGroup>
      </form>
    </AuthPage>
  )
}
