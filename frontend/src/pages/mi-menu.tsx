import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { deleteCategory, deleteDish, type Category, type Dish } from '@/api/menu'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { LoadError } from '@/components/load-error'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CategoryDialog } from '@/features/menu/category-dialog'
import { DishDialog } from '@/features/menu/dish-dialog'
import { DishRow } from '@/features/menu/dish-row'
import { useMenu } from '@/features/menu/use-menu'

/** La ventana abierta: solo puede haber una. */
type OpenDialog =
  | { type: 'save-category'; category?: Category }
  | { type: 'delete-category'; category: Category }
  | { type: 'save-dish'; categoryId: number; dish?: Dish }
  | { type: 'delete-dish'; dish: Dish }

export function MiMenuPage() {
  const { state, retry, saveCategory, removeCategory, saveDish, removeDish } = useMenu()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const close = () => setDialog(null)

  const categories = state.status === 'ready' ? state.categories : []
  const dishes = state.status === 'ready' ? state.dishes : []
  const dishesOf = (category: Category) => dishes.filter((dish) => dish.categoryId === category.id)
  const selected = categories.find(({ id }) => id === selectedId) ?? categories[0]

  return (
    <>
      <title>Mi menú · MenuYa</title>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Mi menú</h1>
        {state.status === 'ready' && (
          <Button
            variant="outline"
            className="h-11 px-4"
            onClick={() => setDialog({ type: 'save-category' })}
          >
            <Plus />
            Nueva categoría
          </Button>
        )}
      </div>

      {state.status === 'loading' && (
        <Spinner aria-label="Cargando" className="mx-auto mt-16 size-8" />
      )}
      {state.status === 'failed' && <LoadError message={state.message} onRetry={retry} />}
      {state.status === 'ready' && !selected && (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-lg font-semibold">Tu menú está vacío</p>
            <p className="text-muted-foreground">
              Lo armamos a partir de tu carta, o empieza tú por una categoría, como Entradas o
              Bebidas.
            </p>
            <Button asChild className="mt-4 h-11 px-4 text-base">
              <Link to="/panel/cargar">Cargar mi carta con una foto</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {selected && (
        <Tabs
          value={String(selected.id)}
          onValueChange={(id) => setSelectedId(Number(id))}
          className="gap-4"
        >
          <div className="-mx-4 -mb-2 overflow-x-auto px-4 pb-2">
            <TabsList className="group-data-horizontal/tabs:h-11">
              {categories.map(({ id, name }) => (
                <TabsTrigger key={id} value={String(id)} className="px-4">
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {categories.map((category) => (
            <TabsContent key={category.id} value={String(category.id)}>
              <Card>
                <CardContent>
                  <div className="flex items-center border-b pb-2">
                    <h2 className="mr-auto min-w-0 text-lg font-bold break-words">
                      {category.name}
                    </h2>
                    <Button
                      variant="ghost"
                      className="size-11"
                      aria-label="Renombrar categoría"
                      onClick={() => setDialog({ type: 'save-category', category })}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      className="size-11"
                      aria-label="Borrar categoría"
                      onClick={() => setDialog({ type: 'delete-category', category })}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  {dishesOf(category).length === 0 ? (
                    <p className="py-6 text-center text-muted-foreground">
                      Esta categoría aún no tiene platillos
                    </p>
                  ) : (
                    <ul className="divide-y">
                      {dishesOf(category).map((dish) => (
                        <DishRow
                          key={dish.id}
                          dish={dish}
                          onChange={saveDish}
                          onEdit={() =>
                            setDialog({ type: 'save-dish', categoryId: category.id, dish })
                          }
                          onDelete={() => setDialog({ type: 'delete-dish', dish })}
                        />
                      ))}
                    </ul>
                  )}
                  <Button
                    className="mt-2 h-11 w-full text-base"
                    onClick={() => setDialog({ type: 'save-dish', categoryId: category.id })}
                  >
                    <Plus />
                    Agregar platillo
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      )}

      {dialog?.type === 'save-category' && (
        <CategoryDialog
          category={dialog.category}
          onSaved={(category) => {
            saveCategory(category)
            setSelectedId(category.id)
          }}
          onClose={close}
        />
      )}
      {dialog?.type === 'save-dish' && (
        <DishDialog
          categoryId={dialog.categoryId}
          dish={dialog.dish}
          onSaved={saveDish}
          onClose={close}
        />
      )}
      {dialog?.type === 'delete-category' && (
        <ConfirmDialog
          title={`¿Borrar «${dialog.category.name}»?`}
          action="Borrar"
          destructive
          onClose={close}
          onConfirm={async () => {
            await deleteCategory(dialog.category.id)
            removeCategory(dialog.category.id)
            close()
          }}
        >
          {alsoDeleted(dishesOf(dialog.category).length)}No se puede deshacer.
        </ConfirmDialog>
      )}
      {dialog?.type === 'delete-dish' && (
        <ConfirmDialog
          title={`¿Borrar «${dialog.dish.name}»?`}
          action="Borrar"
          destructive
          onClose={close}
          onConfirm={async () => {
            await deleteDish(dialog.dish.id)
            removeDish(dialog.dish.id)
            close()
          }}
        >
          Si solo se acabó por hoy, puedes marcarlo como agotado. Borrarlo no se puede deshacer.
        </ConfirmDialog>
      )}
    </>
  )
}

function alsoDeleted(dishCount: number): string {
  if (dishCount === 0) return ''
  return dishCount === 1
    ? 'También se borrará 1 platillo. '
    : `También se borrarán ${dishCount} platillos. `
}
