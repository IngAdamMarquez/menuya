import type { MenuDraft } from '#extraction/menu_draft'
import type MenuImport from '#models/menu_import'

export function presentMenuImport(menuImport: MenuImport) {
  return {
    id: menuImport.id,
    status: menuImport.status,
    draft: menuImport.draft,
    reviewCount: menuImport.draft ? countDoubtful(menuImport.draft) : 0,
  }
}

/** Los platillos que el dueño debe mirar con cuidado. */
function countDoubtful({ categories }: MenuDraft): number {
  return categories
    .flatMap(({ dishes }) => dishes)
    .filter(({ confidence, issues }) => confidence === 'low' || issues.length > 0).length
}
