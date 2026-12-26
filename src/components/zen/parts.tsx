'use client'

import Image from 'next/image'
import { intro, socials, topLinks } from './content'
import s from './parts.module.css'

export const external = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function Top() {
  return (
    <header className={s.top}>
      <h1>
        <a href="#top">{intro.name}</a>
      </h1>
      <nav aria-label="Main">
        {topLinks.map((l) => (
          <a key={l.label} href={l.href} {...external(l.href)}>
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  )
}

export function Portrait() {
  return (
    <div className={s.portrait}>
      {/* Already sized and compressed, so it skips the image resizer. */}
      <Image src="/zen/ankit.webp" alt="Ankit Bhatia" fill priority unoptimized />
    </div>
  )
}

export function Foot() {
  return (
    <footer className={s.foot}>
      {socials.map((l) => (
        <a key={l.label} href={l.href} {...external(l.href)}>
          {l.label}
        </a>
      ))}
    </footer>
  )
}
