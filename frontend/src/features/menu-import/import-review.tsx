import { TriangleAlert } from 'lucide-react'
import { useEffect, useReducer, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { getRestaurant } from '@/api/account'
import { ApiError } from '@/api/client'
import { confirmMenuImport, discardMenuImport, type MenuDraft } from '@/api/menu-imports'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ErrorAlert } from '@/components/error-alert'
import { TextField } from '@/components/text-field'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { useSubmit } from '@/features/session/use-submit'
import { DishEditor } from './dish-editor'
import {
  categoryProblem,
  locate,
  reviewReducer,
  startReview,
  toMenu,
  whatIsMissing,
  type Rejection,
} from './review'
import { forgetReview, saveReview, savedReview } from './saved-review'

/** La ventana abierta: solo puede haber una. */
type OpenDialog = { type: 'discard' } | { type: 'replace'; dishCount: number }

interface ImportReviewProps {
  importId: number
  draft: MenuDraft
}

/** El borrador de la IA, para corregirlo y confirmarlo. Hasta entonces el menú no cambia. */
export function ImportReview({ importId, draft }: ImportReviewProps) {
  const navigate = useNavigate()
  const { submit, pending, message, formRef: area } = useSubmit<HTMLDivElement>()
  const [categories, dispatch] = useReducer(
    reviewReducer,
    draft,
    () => savedReview(importId) ?? startReview(draft),
  )
  const [rejections, setRejections] = useState<Rejection[]>([])
  const [dialog, setDialog] = useState<OpenDialog | null>(null)

  useEffect(() => saveReview(importId, categories), [importId, categories])

  const doubtful = categories.flatMap(({ name, dishes }) =>
    dishes.filter(({ doubts }) => doubts.length > 0).map((dish) => ({ dish, category: name })),
  )
  const missing = whatIsMissing(categories, rejections)

  function leave(path: string) {
    forgetReview(importId)
    // «Atrás» no debe volver a un borrador que ya no existe.
    navigate(path, { replace: true })
  }

  const confirm = () =>
    submit(async () => {
      const { dishCount } = await getRestaurant()
      if (dishCount > 0) setDialog({ type: 'replace', dishCount })
      else await replaceMenu()
    })

  async function replaceMenu() {
    try {
      const { dishesCreated } = await confirmMenuImport(importId, toMenu(categories))
      leave('/panel/menu')
      toast.success(
        dishesCreated === 1 ? 'Se creó 1 platillo' : `Se crearon ${dishesCreated} platillos`,
      )
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      const located = locate(error.fields, categories)
      setRejections(located)
      // Si no se sabe a qué platillo se refiere, al menos se dice en general.
      throw located.length > 0 ? error : new ApiError(error.code, error.message)
    }
  }

  return (
    <div ref={area} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Revisa tu carta</h1>
        <p className="text-muted-foreground">Tu menú no cambia hasta que confirmes.</p>
      </div>
      {draft.warnings.map((warning) => (
        <Alert
          key={warning}
          role="note"
          className="border-transparent bg-warning text-warning-foreground"
        >
          <TriangleAlert />
          <AlertTitle>{warning}</AlertTitle>
        </Alert>
      ))}

      {/* Mientras se confirma no se puede escribir: esos cambios ya no llegarían al menú. */}
      <div inert={pending} className="space-y-6 [&_:is(input,textarea)]:scroll-my-32">
        {doubtful.length > 0 && (
          <section aria-labelledby="doubtful" className="space-y-3">
            <h2 id="doubtful" className="text-lg font-bold">
              {doubtful.length === 1
                ? '1 platillo necesita tu revisión'
                : `${doubtful.length} platillos necesitan tu revisión`}
            </h2>
            {doubtful.map(({ dish, category }) => (
              <DishEditor key={dish.key} {...{ dish, category, rejections, dispatch }} />
            ))}
          </section>
        )}

        {categories.map((category) => {
          const reviewed = category.dishes.filter(({ doubts }) => doubts.length === 0)
          return (
            <section key={category.key} aria-label={category.name.trim() || 'Categoría sin nombre'}>
              <Card>
                <CardContent className="divide-y">
                  <div className="pb-4">
                    <TextField
                      label="Nombre de la categoría"
                      className="h-11 font-semibold"
                      autoComplete="off"
                      maxLength={60}
                      value={category.name}
                      onChange={({ target }) =>
                        dispatch({ type: 'rename', category: category.key, name: target.value })
                      }
                      error={categoryProblem(category, rejections)}
                    />
                  </div>
                  {reviewed.map((dish) => (
                    <DishEditor key={dish.key} {...{ dish, rejections, dispatch }} />
                  ))}
                  {reviewed.length === 0 && (
                    <p className="pt-4 text-muted-foreground">
                      Sus platillos están arriba, por revisar.
                    </p>
                  )}
                </CardContent>
              </Card>
            </section>
          )
        })}
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 -mb-6 flex flex-col gap-2 border-t bg-card px-4 py-3">
        <ErrorAlert message={message} />
        {missing && categories.length > 0 && (
          <Button
            variant="link"
            className="-my-2 h-11 self-start px-0 text-destructive underline"
            onClick={() =>
              area.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
            }
          >
            {missing}
          </Button>
        )}
        {categories.length === 0 && <p className="text-sm text-destructive">{missing}</p>}
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="h-11 px-4"
            disabled={pending}
            onClick={() => setDialog({ type: 'discard' })}
          >
            Descartar
          </Button>
          <Button
            className="h-11 flex-1 text-base"
            disabled={pending || missing !== null}
            onClick={confirm}
          >
            {pending && <Spinner aria-hidden="true" role="presentation" />}
            Confirmar
          </Button>
        </div>
      </div>

      {dialog?.type === 'replace' && (
        <ConfirmDialog
          title="¿Sustituir tu menú?"
          action="Sustituir"
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            // Se cierra antes: si algo falla, lo que hay que corregir está debajo.
            setDialog(null)
            submit(replaceMenu)
          }}
        >
          Esto sustituye{' '}
          {dialog.dishCount === 1 ? 'el único platillo' : `los ${dialog.dishCount} platillos`} de tu
          menú actual.
        </ConfirmDialog>
      )}
      {dialog?.type === 'discard' && (
        <ConfirmDialog
          title="¿Descartar esta carta?"
          action="Descartar"
          destructive
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            await discardMenuImport(importId)
            leave('/panel/cargar')
          }}
        >
          Se borran las fotos y lo que hayas corregido. Tu menú actual no cambia.
        </ConfirmDialog>
      )}
    </div>
  )
}
