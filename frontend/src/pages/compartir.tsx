import { LoadError } from '@/components/load-error'
import { Spinner } from '@/components/ui/spinner'
import { useFreshRestaurant } from '@/features/restaurant/use-fresh-restaurant'
import { useRestaurant, useSession } from '@/features/session/session-context'
import { PublishedMenu } from '@/features/share/published-menu'
import { UnpublishedMenu } from '@/features/share/unpublished-menu'

export function CompartirPage() {
  const restaurant = useRestaurant()
  const { signIn } = useSession()
  const { state, retry } = useFreshRestaurant()
  const Menu = restaurant.isPublished ? PublishedMenu : UnpublishedMenu

  return (
    <>
      <title>Compartir · MenuYa</title>
      <h1 className="text-2xl font-bold">Compartir</h1>
      {state.status === 'loading' && (
        <Spinner aria-label="Cargando" className="mx-auto mt-16 size-8" />
      )}
      {state.status === 'failed' && <LoadError message={state.message} onRetry={retry} />}
      {state.status === 'ready' && <Menu restaurant={restaurant} onChange={signIn} />}
    </>
  )
}
