import { createCategory, renameCategory, type Category } from '@/api/menu'
import { FormDialog } from '@/components/form-dialog'
import { TextField } from '@/components/text-field'
import { useSubmit } from '@/features/session/use-submit'

interface CategoryDialogProps {
  /** Sin categoría, crea una nueva. */
  category?: Category
  onSaved: (category: Category) => void
  onClose: () => void
}

export function CategoryDialog({ category, onSaved, onClose }: CategoryDialogProps) {
  const { submit, pending, message, fields, formRef } = useSubmit()

  const save = (form: FormData) =>
    submit(async () => {
      const name = String(form.get('name'))
      onSaved(await (category ? renameCategory(category.id, name) : createCategory(name)))
      onClose()
    })

  return (
    <FormDialog
      title={category ? 'Renombrar categoría' : 'Nueva categoría'}
      onSubmit={save}
      {...{ pending, message, formRef, onClose }}
    >
      <TextField
        label="Nombre"
        name="name"
        autoComplete="off"
        defaultValue={category?.name}
        error={fields.name}
      />
    </FormDialog>
  )
}
