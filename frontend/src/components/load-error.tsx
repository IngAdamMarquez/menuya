import { Button } from '@/components/ui/button'
import { ErrorAlert } from './error-alert'

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <ErrorAlert message={message} />
      <Button className="h-11 text-base" onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  )
}
