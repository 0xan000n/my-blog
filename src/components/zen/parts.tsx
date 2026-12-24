'use client'

import Image from 'next/image'
import { identities, intro, socials, topLinks } from './content'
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

export function Portrait({ className = '' }: { className?: string }) {
  return (
    <div className={`${s.portrait} ${className}`}>
      {/* Already sized and compressed, so it skips the image resizer. */}
      <Image src="/zen/ankit.webp" alt="Ankit Bhatia" fill priority unoptimized />
    </div>
  )
}

/** The words under the wheel: the one-line intro, or the identity that is selected. */
export function Caption({
  active,
  live = true,
  verse,
}: {
  active: number | null
  live?: boolean
  verse?: { text: string; source: string }
}) {
  const id = active === null ? null : identities[active]
  return (
    <div className={s.caption} aria-live={live ? 'polite' : 'off'}>
      <div key={active ?? 'intro'} className={s.fade}>
        <h2>{id ? id.name : intro.line}</h2>
        {!id && verse && (
          <p>
            {verse.text} <cite>{verse.source}</cite>
          </p>
        )}
        {id && (
          <p>
            {id.line}{' '}
            {id.link && (
              <a href={id.link.href} {...external(id.link.href)}>
                {id.link.label}
              </a>
            )}
          </p>
        )}
      </div>
    </div>
  )
}

/** A word set along the top of a circle, turned to its place on the wheel. */
export function RimWord({
  index,
  pathId,
  active,
  onSelect,
  className,
}: {
  index: number
  pathId: string
  active: boolean
  onSelect: (i: number) => void
  className: string
}) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={active}
      aria-label={identities[index].name}
      transform={`rotate(${index * 45})`}
      className={className}
      onClick={() => onSelect(index)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(index)
        }
      }}
    >
      <text textAnchor="middle">
        <textPath href={`#${pathId}`} startOffset="50%">
          {identities[index].name}
        </textPath>
      </text>
    </g>
  )
}

/** Circle that starts at the bottom, so its 50% point is the top. */
export const rimPath = (r: number) => `M0 ${r}A${r} ${r} 0 0 1 0 ${-r}A${r} ${r} 0 0 1 0 ${r}`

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
