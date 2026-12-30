import type { ReactNode } from 'react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card'
import { Logo } from './logo'

interface AuthPageProps {
  title: string
  description: string
  footer: ReactNode
  children: ReactNode
}

/** El marco común de registro y entrada. */
export function AuthPage({ title, description, footer, children }: AuthPageProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-4 py-8 sm:justify-center">
      <title>{`${title} · MenuYa`}</title>
      <div className="text-center">
        <Logo />
      </div>
      <Card>
        <CardHeader>
          <h1 className="text-xl font-bold">{title}</h1>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
        <CardFooter className="justify-center text-sm">{footer}</CardFooter>
      </Card>
    </main>
  )
}
