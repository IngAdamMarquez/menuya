import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <Button type="submit" disabled={pending} className="h-11 w-full text-base">
      {pending && <Spinner aria-hidden="true" role="presentation" />}
      {children}
    </Button>
  )
}
