import type { ReactNode } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useSubmit } from '@/features/session/use-submit'
import { ErrorAlert } from './error-alert'

interface ConfirmDialogProps {
  title: string
  children: ReactNode
  /** Lo que dice el botón que sigue adelante. */
  action: string
  destructive?: boolean
  /** Lo hace en el servidor. Si falla, la pregunta sigue abierta y dice por qué. */
  onConfirm: () => Promise<void>
  onClose: () => void
}

/** Pregunta antes de algo que no se puede deshacer. Se muestra mientras está montada. */
export function ConfirmDialog({
  title,
  children,
  action,
  destructive = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const { submit, pending, message } = useSubmit()

  return (
    <AlertDialog open onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{children}</AlertDialogDescription>
        </AlertDialogHeader>
        <ErrorAlert message={message} />
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11 px-4">Cancelar</AlertDialogCancel>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            className="h-11 px-4"
            disabled={pending}
            onClick={() => submit(onConfirm)}
          >
            {action}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
