import type { ComponentProps, ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { FormField } from './form-field'

type TextFieldProps = ComponentProps<typeof Input> & {
  label: string
  hint?: ReactNode
  error?: string
}

/** Un campo de una línea con su etiqueta, su ayuda y su error. */
export function TextField({ label, hint, error, ...props }: TextFieldProps) {
  return (
    <FormField label={label} hint={hint} error={error}>
      {(control) => <Input className="h-11" {...control} {...props} />}
    </FormField>
  )
}
