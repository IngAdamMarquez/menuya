import { useRef, useState, type ReactNode } from 'react'
import type { PublicCategory } from '@/api/public-menu'
import { Button } from '@/components/ui/button'
import { CategorySection } from './category-section'

/** Los platillos por categoría, con botones para quedarse solo con una. */
export function MenuBrowser({ categories }: { categories: PublicCategory[] }) {
  const [selected, setSelected] = useState<PublicCategory | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  function select(category: PublicCategory | null) {
    setSelected(category)
    // Quien ya había bajado empieza por el principio de lo que eligió, no por el final.
    const list = listRef.current
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView()
  }

  return (
    <>
      {categories.length > 1 && (
        <nav
          aria-label="Categorías"
          className="sticky top-0 z-10 flex gap-2 overflow-x-auto bg-background px-4 py-3 [scrollbar-width:thin] pointer-coarse:[scrollbar-width:none]"
        >
          <FilterButton pressed={selected === null} onClick={() => select(null)}>
            Todos
          </FilterButton>
          {categories.map((category) => (
            <FilterButton
              key={category.name}
              pressed={selected === category}
              onClick={() => select(category)}
            >
              {category.name}
            </FilterButton>
          ))}
        </nav>
      )}
      <div ref={listRef} className="scroll-mt-17 space-y-6 px-4 py-2">
        {(selected ? [selected] : categories).map((category) => (
          <CategorySection key={category.name} category={category} />
        ))}
      </div>
    </>
  )
}

interface FilterButtonProps {
  pressed: boolean
  onClick: () => void
  children: ReactNode
}

function FilterButton({ pressed, onClick, children }: FilterButtonProps) {
  return (
    <Button
      variant="outline"
      aria-pressed={pressed}
      onClick={onClick}
      className="h-11 rounded-full px-4 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground aria-pressed:hover:text-background"
    >
      {children}
    </Button>
  )
}
