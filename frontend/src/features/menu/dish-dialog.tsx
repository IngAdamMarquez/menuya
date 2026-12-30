import { createDish, updateDish, type Dish } from '@/api/menu'
import { FormDialog } from '@/components/form-dialog'
import { FormField } from '@/components/form-field'
import { TextField } from '@/components/text-field'
import { Textarea } from '@/components/ui/textarea'
import { useSubmit } from '@/features/session/use-submit'
import { formatAmount, parsePrice } from './price'

interface DishDialogProps {
  categoryId: number
  /** Sin platillo, crea uno nuevo en esa categoría. */
  dish?: Dish
  onSaved: (dish: Dish) => void
  onClose: () => void
}

export function DishDialog({ categoryId, dish, onSaved, onClose }: DishDialogProps) {
  const { submit, pending, message, fields, formRef } = useSubmit()

  const save = (form: FormData) =>
    submit(async () => {
      const values = {
        name: String(form.get('name')),
        description: String(form.get('description')),
        priceCents: parsePrice(String(form.get('price'))),
      }
      onSaved(await (dish ? updateDish(dish.id, values) : createDish(categoryId, values)))
      onClose()
    })

  return (
    <FormDialog
      title={dish ? 'Editar platillo' : 'Agregar platillo'}
      onSubmit={save}
      // La categoría no es un campo del formulario: si ya no existe, se dice en general.
      message={message ?? fields.categoryId ?? null}
      {...{ pending, formRef, onClose }}
    >
      <TextField
        label="Nombre"
        name="name"
        autoComplete="off"
        defaultValue={dish?.name}
        error={fields.name}
      />
      <FormField label="Descripción" hint="Opcional" error={fields.description}>
        {(control) => (
          <Textarea name="description" defaultValue={dish?.description ?? ''} {...control} />
        )}
      </FormField>
      <TextField
        label="Precio"
        name="price"
        inputMode="decimal"
        autoComplete="off"
        defaultValue={dish && formatAmount(dish.priceCents)}
        hint="En pesos. Por ejemplo: 185 o 185.50"
        error={fields.priceCents}
      />
    </FormDialog>
  )
}
