'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { options } from './content'
import s from './Switcher.module.css'

/** Review aid only: flip between the options. Delete it once one is chosen. */
export function Switcher() {
  const pathname = usePathname()
  const router = useRouter()
  const current = options.findIndex((o) => pathname === `/zen/${o.slug}`)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const option = options[Number(e.key) - 1]
      if (option) router.push(`/zen/${option.slug}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [router])

  if (current < 0) return null
  return (
    <nav className={s.bar} aria-label="Landing page options">
      {options.map((o, i) => (
        <Link
          key={o.slug}
          href={`/zen/${o.slug}`}
          aria-current={i === current ? 'page' : undefined}
          aria-label={`Option ${i + 1}: ${o.name}`}
          title={o.name}
        >
          {i + 1}
        </Link>
      ))}
      <Link href="/zen" className={s.all}>
        All
      </Link>
    </nav>
  )
}
