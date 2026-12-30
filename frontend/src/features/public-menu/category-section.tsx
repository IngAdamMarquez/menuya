import { useId } from 'react'
import type { PublicCategory, PublicDish } from '@/api/public-menu'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { formatPrice } from '@/features/menu/price'

export function CategorySection({ category }: { category: PublicCategory }) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="space-y-3">
      <h2
        id={titleId}
        className="border-l-4 border-brand pl-2.5 text-lg font-bold wrap-anywhere"
      >
        {category.name}
      </h2>
      <Card className="py-0">
        <CardContent>
          <ul className="divide-y">
            {category.dishes.map((dish, index) => (
              // Dos platillos pueden llamarse igual, y la lista no cambia de orden.
              <DishItem key={index} dish={dish} />
            ))}
          </ul>
        </CardContent>
      </Card>
    </section>
  )
}

function DishItem({ dish }: { dish: PublicDish }) {
  const tone = dish.isAvailable ? 'font-semibold' : 'font-semibold text-muted-foreground'
  return (
    <li className="flex gap-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base">
          <span className={`${tone} min-w-0 wrap-anywhere`}>{dish.name}</span>
          {!dish.isAvailable && <Badge variant="secondary">Agotado</Badge>}
        </p>
        {dish.description && (
          <p className="text-sm wrap-anywhere text-muted-foreground">{dish.description}</p>
        )}
      </div>
      <p className={`${tone} text-base`}>{formatPrice(dish.priceCents)}</p>
    </li>
  )
}
