'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { options } from './content'
import s from './Switcher.module.css'

const at = (i: number) => options[(i + options.length) % options.length]

/** Review aid only: flip between the options. Delete it once one is chosen. */
export function Switcher() {
  const pathname = usePathname()
  const router = useRouter()
  const current = options.findIndex((o) => pathname === `/zen/${o.slug}`)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      let next = options[Number(e.key) - 1]
      if (current >= 0 && e.key === 'ArrowRight') next = at(current + 1)
      if (current >= 0 && e.key === 'ArrowLeft') next = at(current - 1)
      if (next) router.push(`/zen/${next.slug}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [router, current])

  if (current < 0) return null
  return (
    <nav className={s.bar} aria-label="Landing page options">
      <Link href={`/zen/${at(current - 1).slug}`} aria-label={`Previous: ${at(current - 1).name}`}>
        ←
      </Link>
      <span>
        {current + 1} of {options.length}
      </span>
      <Link href={`/zen/${at(current + 1).slug}`} aria-label={`Next: ${at(current + 1).name}`}>
        →
      </Link>
      <Link href="/zen" className={s.all}>
        All
      </Link>
    </nav>
  )
}
