import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '@/api/client'
import { getMenuImport, type MenuDraft } from '@/api/menu-imports'
import { LoadError } from '@/components/load-error'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { ImportReview } from '@/features/menu-import/import-review'
import { forgetReview } from '@/features/menu-import/saved-review'
import { useSession } from '@/features/session/session-context'

type DraftState =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  /** Ya se confirmó o descartó, o nunca existió. */
  | { status: 'gone' }
  | { status: 'ready'; draft: MenuDraft }

export function RevisarCartaPage() {
  const importId = Number(useParams().id)
  return (
    <>
      <title>Revisar carta · MenuYa</title>
      <Draft key={importId} importId={importId} />
    </>
  )
}

function Draft({ importId }: { importId: number }) {
  const { forget } = useSession()
  const [state, setState] = useState<DraftState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    getMenuImport(importId).then(
      ({ status, draft }) => {
        if (!current) return
        if (status === 'ready' && draft) return setState({ status, draft })
        forgetReview(importId)
        setState({ status: 'gone' })
      },
      (error: unknown) => {
        if (!current) return
        const known = error instanceof ApiError ? error : null
        if (known?.code === 'unauthenticated') return forget()
        if (known?.code === 'not_found') return setState({ status: 'gone' })
        setState({ status: 'failed', message: known?.message ?? 'Algo falló. Inténtalo de nuevo' })
      },
    )
    return () => {
      current = false
    }
  }, [importId, attempt, forget])

  function retry() {
    setState({ status: 'loading' })
    setAttempt((count) => count + 1)
  }

  if (state.status === 'loading') {
    return <Spinner aria-label="Cargando" className="mx-auto mt-16 size-8" />
  }
  if (state.status === 'failed') return <LoadError message={state.message} onRetry={retry} />
  if (state.status === 'ready') return <ImportReview importId={importId} draft={state.draft} />
  return (
    <Card>
      <CardContent className="py-8 text-center">
        <h1 className="text-lg font-semibold">Este borrador ya no está disponible</h1>
        <p className="text-muted-foreground">Puede que ya lo hayas confirmado o descartado.</p>
        <Button asChild className="mt-4 h-11 px-4 text-base">
          <Link to="/panel/cargar">Cargar otra carta</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
