import { Pencil, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { updateDish, type Dish } from '@/api/menu'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useSession } from '@/features/session/session-context'
import { formatPrice } from './price'

interface DishRowProps {
  dish: Dish
  onChange: (dish: Dish) => void
  onEdit: () => void
  onDelete: () => void
}

export function DishRow({ dish, onChange, onEdit, onDelete }: DishRowProps) {
  const { forget } = useSession()
  const saving = useRef(false)

  /** Se ve al instante; si el servidor no lo guarda, vuelve a como estaba. */
  async function toggle(isAvailable: boolean) {
    if (saving.current) return
    saving.current = true
    onChange({ ...dish, isAvailable })
    try {
      onChange(await updateDish(dish.id, { isAvailable }))
    } catch (error) {
      if (error instanceof ApiError && error.code === 'unauthenticated') return forget()
      onChange(dish)
      toast.error(error instanceof ApiError ? error.message : 'Algo falló. Inténtalo de nuevo')
    } finally {
      saving.current = false
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 py-3">
      <div className="min-w-0 flex-1 basis-40">
        <p className="font-semibold break-words">{dish.name}</p>
        {dish.description && (
          <p className="line-clamp-2 text-sm break-words text-muted-foreground">
            {dish.description}
          </p>
        )}
      </div>
      <p className="self-start font-semibold sm:self-center">{formatPrice(dish.priceCents)}</p>
      <div className="flex w-full items-center sm:w-auto">
        <label className="mr-auto flex h-11 w-28 cursor-pointer items-center gap-2 text-sm">
          <Switch
            aria-label={`${dish.name} disponible`}
            checked={dish.isAvailable}
            onCheckedChange={toggle}
          />
          <span aria-hidden="true">{dish.isAvailable ? 'Activo' : 'Agotado'}</span>
        </label>
        <Button variant="ghost" className="size-11" aria-label={`Editar ${dish.name}`} onClick={onEdit}>
          <Pencil />
        </Button>
        <Button variant="ghost" className="size-11" aria-label={`Borrar ${dish.name}`} onClick={onDelete}>
          <Trash2 />
        </Button>
      </div>
    </li>
  )
}
