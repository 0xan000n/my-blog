'use client'

import { usePathname } from 'next/navigation'

/** The normal site frame. The /zen landing options are full-bleed and bring their own. */
export function SiteChrome({
  nav,
  footer,
  children,
}: {
  nav: React.ReactNode
  footer: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  if (pathname === '/zen' || pathname.startsWith('/zen/')) return <>{children}</>

  return (
    <div className="mx-auto w-full max-w-2xl px-6 sm:px-8 flex flex-col min-h-screen">
      {nav}
      <main className="flex-1 py-8">{children}</main>
      {footer}
    </div>
  )
}
