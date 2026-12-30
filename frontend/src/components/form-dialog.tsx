import type { FormEvent, ReactNode, RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { ErrorAlert } from './error-alert'

interface FormDialogProps {
  title: string
  pending: boolean
  message: string | null
  formRef: RefObject<HTMLFormElement | null>
  onSubmit: (form: FormData) => void
  onClose: () => void
  children: ReactNode
}

/** Una ventana con un formulario. Se muestra mientras está montada. */
export function FormDialog({
  title,
  pending,
  message,
  formRef,
  onSubmit,
  onClose,
  children,
}: FormDialogProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(new FormData(event.currentTarget))
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid gap-4">
          <FieldGroup>
            {children}
            <ErrorAlert message={message} />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" className="h-11 px-4" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" className="h-11 px-4" disabled={pending}>
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
