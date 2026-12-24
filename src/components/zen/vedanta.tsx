'use client'

import { useEffect, useRef, useState } from 'react'
import { formatDate, identities, intro, posts } from './content'
import { external, Foot, Portrait, Top } from './parts'
import s from './vedanta.module.css'

/**
 * Hovering an identity changes the world; it stays changed until another is chosen, so
 * the link in the caption can be reached. Resting on the photo brings back stillness.
 * Short delays stop the background flickering as the pointer crosses the wheel.
 */
export function useIdentity() {
  const [active, setActive] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const choose = (value: number | null, delay = 0) => {
    clearTimeout(timer.current)
    if (delay) timer.current = setTimeout(() => setActive(value), delay)
    else setActive(value)
  }
  const cancel = () => clearTimeout(timer.current)
  return { active, choose, cancel }
}

type Wheel = ReturnType<typeof useIdentity>

export function Self({ wheel, className }: { wheel: Wheel; className?: string }) {
  return (
    <button
      type="button"
      className={`${s.self} ${className ?? ''}`}
      aria-label="Ankit Bhatia. Return to stillness"
      onClick={() => wheel.choose(null)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && wheel.choose(null, 650)}
      onPointerLeave={wheel.cancel}
    >
      <Portrait />
    </button>
  )
}

export function Word({
  index,
  wheel,
  className = '',
  onPress,
  children,
}: {
  index: number
  wheel: Wheel
  className?: string
  /** Replaces what a click does. Hovering and focusing still choose. */
  onPress?: () => void
  children?: React.ReactNode
}) {
  return (
    <button
      type="button"
      className={`${s.word} ${className}`}
      style={{ '--a': `${index * 45}deg`, '--i': index } as React.CSSProperties}
      aria-pressed={wheel.active === index}
      onPointerEnter={(e) => e.pointerType === 'mouse' && wheel.choose(index, 110)}
      onPointerLeave={wheel.cancel}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && wheel.choose(index)}
      onClick={onPress ?? (() => wheel.choose(index))}
    >
      {children}
      <span>{identities[index].name}</span>
    </button>
  )
}

export function Writing({ className = '' }: { className?: string }) {
  return (
    <section id="writing" className={`${s.writing} ${className}`}>
      <h2>Writing</h2>
      <ul>
        {posts.map((p) => (
          <li key={p.href}>
            <a href={p.href}>
              <h3>{p.title}</h3>
              <time dateTime={p.date}>{formatDate(p.date)}</time>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * The full-screen composition for the photographic backgrounds: the wheel in the middle,
 * the words set in the two lower corners, everything over one canvas.
 */
export function World({
  wheel,
  className,
  canvas,
  stage,
  note,
  verse,
  children,
}: {
  wheel: Wheel
  className: string
  canvas: React.Ref<HTMLCanvasElement>
  stage: React.Ref<HTMLDivElement>
  /** What the background is showing for the identity that is chosen. */
  note: string | null
  verse: { text: string; source: string }
  children?: React.ReactNode
}) {
  const { active } = wheel
  const id = active === null ? null : identities[active]
  return (
    <div id="top" className={`${s.world} ${className}`}>
      <Top />
      <main>
        <section className={s.scene}>
          <canvas ref={canvas} aria-hidden="true" />
          <div ref={stage} className={s.wheel} data-chosen={id ? '' : undefined}>
            {children}
            <Self wheel={wheel} className={s.still} />
            {identities.map((identity, i) => (
              <Word key={identity.name} index={i} wheel={wheel} />
            ))}
          </div>
          <div className={s.plate} aria-live="polite">
            <div key={active ?? 'rest'}>
              <h2 data-long={id ? undefined : ''}>{id ? id.name : intro.line}</h2>
              <p>
                {id ? id.line : verse.text}
                {id?.link && (
                  <a href={id.link.href} {...external(id.link.href)}>
                    {id.link.label}
                  </a>
                )}
                <small>{id ? note : verse.source}</small>
              </p>
            </div>
          </div>
        </section>
        <Writing className={s.list} />
      </main>
      <Foot />
    </div>
  )
}
