'use client'

import { useEffect, useRef, useState } from 'react'
import { formatDate, identities, intro, posts } from './content'
import { external, Foot, Portrait, prefersReducedMotion, Top } from './parts'
import s from './turning.module.css'

const N = identities.length

interface State {
  active: number | null
  /** How far the wheel has been turned, in eighths. Not wrapped, so it never spins back. */
  aim: number
  /** True when the wheel moved on by itself, so screen readers are left in peace. */
  auto: boolean
  stamp: number
}

/**
 * The wheel turns by itself, one identity at a time, bringing each to the top. A person
 * always wins: hovering, tapping or focusing changes the world but holds the wheel still,
 * so nothing slides out from under the pointer. It carries on 12 seconds later.
 */
export function useTurning() {
  const [state, setState] = useState<State>({ active: null, aim: 0, auto: true, stamp: 0 })
  const [paused, setPaused] = useState(false)
  const holding = useRef(false)
  const pending = useRef<{ value: number | null; id: ReturnType<typeof setTimeout> } | null>(null)
  /** Where the wheel is right now, for the backgrounds to read every frame. */
  const turn = useRef(0)
  const wheel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (paused || prefersReducedMotion()) return
    let id: ReturnType<typeof setTimeout>
    const go = () => {
      if (document.hidden || holding.current || scrollY > innerHeight * 0.5) {
        id = setTimeout(go, 1500)
        return
      }
      setState(({ active, aim, stamp }) => {
        const next = active === null ? 0 : active === N - 1 ? null : active + 1
        const by = next === null ? 0 : (((-next - aim) % N) + N * 1.5) % N - N / 2
        return { active: next, aim: aim + by, auto: true, stamp: stamp + 1 }
      })
    }
    id = setTimeout(go, !state.auto ? 12000 : state.active === null ? 2200 : 7000)
    return () => clearTimeout(id)
  }, [state, paused])

  useEffect(() => {
    const from = turn.current
    const began = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const x = prefersReducedMotion() ? 1 : Math.min(1, Math.max(0, (now - began) / 1700))
      turn.current = from + (state.aim - from) * (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2)
      wheel.current?.style.setProperty('--turn', `${turn.current * 45}deg`)
      if (x < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [state.aim])

  const cancel = () => {
    if (pending.current) clearTimeout(pending.current.id)
    pending.current = null
  }
  const choose = (value: number | null) => {
    cancel()
    setState((p) => ({ ...p, active: value, auto: false, stamp: p.stamp + 1 }))
  }
  return {
    ...state,
    paused,
    setPaused,
    turn,
    wheel,
    choose,
    cancel,
    /** Chooses once the pointer has rested here. Fires on movement, so a word that turns under a still pointer is ignored. */
    linger(value: number | null, delay: number) {
      holding.current = true
      if (value === state.active || pending.current?.value === value) return
      cancel()
      pending.current = { value, id: setTimeout(() => choose(value), delay) }
    },
    hold(on: boolean) {
      holding.current = on
    },
  }
}

export type Turning = ReturnType<typeof useTurning>

function Writing() {
  return (
    <section id="writing" className={s.writing}>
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

export function TurningWorld({
  t: { wheel, ...t },
  className = '',
  canvas,
  verse,
}: {
  t: Turning
  className?: string
  canvas: React.Ref<HTMLCanvasElement>
  verse: { text: string; source: string }
}) {
  const id = t.active === null ? null : identities[t.active]
  const leave = () => {
    t.hold(false)
    t.cancel()
  }
  return (
    <div id="top" className={`${s.world} ${className}`}>
      <Top />
      <main>
        <section className={s.scene}>
          <canvas ref={canvas} aria-hidden="true" />
          <div ref={wheel} className={s.wheel}>
            <button
              type="button"
              className={s.self}
              aria-label="Ankit Bhatia. Return to stillness"
              onClick={() => t.choose(null)}
              onPointerMove={(e) => e.pointerType === 'mouse' && t.linger(null, 650)}
              onPointerLeave={leave}
            >
              <Portrait />
            </button>
            {identities.map((identity, i) => (
              <button
                key={identity.name}
                type="button"
                className={s.word}
                style={{ '--a': `${i * 45}deg` } as React.CSSProperties}
                aria-pressed={t.active === i}
                onPointerMove={(e) => e.pointerType === 'mouse' && t.linger(i, 110)}
                onPointerLeave={leave}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && t.choose(i)}
                onClick={() => t.choose(i)}
              >
                <span>{identity.name}</span>
              </button>
            ))}
          </div>
          <div className={s.plate}>
            <h2 key={`${t.active}`} data-long={id ? undefined : ''}>
              {id ? id.name : intro.line}
            </h2>
            <div className={s.side} onPointerEnter={() => t.hold(true)} onPointerLeave={() => t.hold(false)}>
              <p key={`${t.active}`} aria-live={t.auto ? 'off' : 'polite'}>
                {id ? id.line : verse.text}{' '}
                {id?.link && (
                  <a href={id.link.href} {...external(id.link.href)} onFocus={() => t.hold(true)} onBlur={() => t.hold(false)}>
                    {id.link.label}
                  </a>
                )}
                {!id && <small>{verse.source}</small>}
              </p>
            </div>
          </div>
          <button type="button" className={s.pause} onClick={() => t.setPaused(!t.paused)}>
            {t.paused ? 'Play' : 'Pause'}
          </button>
        </section>
        <Writing />
      </main>
      <Foot />
    </div>
  )
}
