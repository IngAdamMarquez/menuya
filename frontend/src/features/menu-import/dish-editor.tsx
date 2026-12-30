import { memo, type Dispatch } from 'react'
import { FormField } from '@/components/form-field'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  dishProblems,
  type DishField,
  type Rejection,
  type ReviewAction,
  type ReviewDish,
} from './review'

interface DishEditorProps {
  dish: ReviewDish
  /** Solo entre los dudosos, donde el platillo está fuera de su categoría. */
  category?: string
  rejections: Rejection[]
  dispatch: Dispatch<ReviewAction>
}

/** Un platillo del borrador. Con `memo`, escribir en uno no vuelve a pintar los demás. */
export const DishEditor = memo(function DishEditor({
  dish,
  category,
  rejections,
  dispatch,
}: DishEditorProps) {
  const problems = dishProblems(dish, rejections)
  const name = dish.name.trim() || 'Platillo sin nombre'
  const doubtful = dish.doubts.length > 0
  const edit = (field: DishField) => (event: { target: { value: string } }) =>
    dispatch({ type: 'edit', dish: dish.key, field, value: event.target.value })

  return (
    <div
      role="group"
      aria-label={name}
      className={doubtful ? 'space-y-3 rounded-xl bg-warning p-4' : 'space-y-3 py-4 last:pb-0'}
    >
      {doubtful && (
        <p className="text-sm break-words text-warning-foreground">
          <strong className="font-semibold">{dish.doubts.join('. ')}</strong> · {category}
        </p>
      )}
      <div className="grid grid-cols-[1fr_7rem] items-start gap-3 sm:grid-cols-[1fr_10rem]">
        <TextField
          label="Nombre"
          className="h-11 bg-card"
          autoComplete="off"
          maxLength={120}
          value={dish.name}
          onChange={edit('name')}
          error={problems.name}
        />
        <TextField
          label="Precio"
          className="h-11 bg-card"
          inputMode="decimal"
          autoComplete="off"
          value={dish.price}
          onChange={edit('price')}
          error={problems.price}
        />
      </div>
      <FormField label="Descripción" error={problems.description}>
        {(control) => (
          <Textarea
            // Empieza del alto de un renglón y crece con lo que se escribe.
            className="min-h-11 resize-none bg-card py-2.5"
            rows={1}
            maxLength={500}
            value={dish.description}
            onChange={edit('description')}
            {...control}
          />
        )}
      </FormField>
      <div className="flex justify-between">
        <Button
          variant="ghost"
          className="h-11 px-4"
          aria-label={`Quitar ${name}`}
          onClick={() => dispatch({ type: 'remove', dish: dish.key })}
        >
          Quitar
        </Button>
        {doubtful && (
          <Button
            variant="outline"
            className="h-11 px-4"
            disabled={Object.values(problems).some(Boolean)}
            onClick={() => dispatch({ type: 'approve', dish: dish.key })}
          >
            Está bien
          </Button>
        )}
      </div>
    </div>
  )
})
