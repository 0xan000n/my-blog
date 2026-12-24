'use client'

import { useEffect, useRef, useState } from 'react'
import { Shippori_Mincho } from 'next/font/google'
import { Caption, Foot, Portrait, Top, prefersReducedMotion } from '@/components/zen/parts'
import { identities, posts, year } from '@/components/zen/content'
import parts from '@/components/zen/parts.module.css'
import s from './Enso.module.css'

const font = Shippori_Mincho({ weight: ['400', '500'], subsets: ['latin'], display: 'swap' })

/** Small seeded generator, so the stroke is the same painting every time. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

const START = Math.PI * 0.72
const SWEEP = Math.PI * 1.88
const STEPS = 420

/** One loaded brush: many bristles that run dry at different moments. */
function makeBrush() {
  const rand = seeded(46)
  return Array.from({ length: 150 }, () => {
    const offset = rand() * 2 - 1
    return {
      offset,
      ink: 0.5 + rand() * 0.75 - Math.abs(offset) * 0.22,
      width: 0.5 + rand() * 1.5,
      lift: rand() * 0.035,
      wave: rand() * 6.28,
      skip: rand() * 6.28,
    }
  })
}

function paint(ctx: CanvasRenderingContext2D, size: number, from: number, to: number) {
  const brush = makeBrush()
  const R = size * 0.4
  const pointAt = (b: (typeof brush)[number], t: number): [number, number] => {
    // The brush lands heavy, thins out, then drifts slightly inward as it lifts.
    const press = Math.min(1, t * 14 + 0.35) * (1 - 0.52 * t) * (t > 0.95 ? (1 - t) * 14 + 0.3 : 1)
    const a = START + SWEEP * t
    const r =
      R * (1.03 - 0.075 * t) +
      Math.sin(a * 2 + 0.6) * R * 0.012 +
      b.offset * press * R * 0.115 +
      Math.sin(t * 22 + b.wave) * R * 0.0022
    return [size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r]
  }
  ctx.strokeStyle = '#161514'
  ctx.lineCap = 'round'
  for (const b of brush) {
    ctx.lineWidth = (b.width * size) / 520
    ctx.beginPath()
    for (let i = from; i < to; i++) {
      const t = i / STEPS
      if (t < b.lift || t > 1 - b.lift) continue
      const dryness = t * 0.92 + Math.sin(t * 34 + b.skip) * 0.16 * t
      if (b.ink < dryness) continue
      ctx.moveTo(...pointAt(b, t))
      ctx.lineTo(...pointAt(b, (i + 1) / STEPS))
    }
    ctx.stroke()
  }
}

function Stroke() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let frame = 0
    let done = prefersReducedMotion()

    const draw = () => {
      cancelAnimationFrame(frame)
      const size = canvas.clientWidth
      const dpr = Math.min(window.devicePixelRatio, 2)
      canvas.width = canvas.height = size * dpr
      ctx.scale(dpr, dpr)
      if (done) return paint(ctx, size, 0, STEPS)

      let last = 0
      const began = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - began - 250) / 2200))
        const next = Math.round((1 - (1 - t) ** 2.2) * STEPS)
        if (next > last) paint(ctx, size, last, next)
        last = next
        if (t < 1) frame = requestAnimationFrame(tick)
        else done = true
      }
      frame = requestAnimationFrame(tick)
    }

    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return <canvas ref={ref} className={s.stroke} aria-hidden="true" />
}

export function Enso() {
  const [active, setActive] = useState<number | null>(null)

  return (
    <div id="top" className={`${s.page} ${font.className}`}>
      <Top />
      <main>
        <section className={`${parts.hero} ${s.hero}`}>
          <div className={s.stage}>
            <Stroke />
            <Portrait className={s.portrait} />
            {identities.map((id, i) => (
              <button
                key={id.name}
                type="button"
                className={s.word}
                style={{ '--a': `${i * 45}deg` } as React.CSSProperties}
                aria-pressed={active === i}
                onClick={() => setActive(active === i ? null : i)}
              >
                {id.name}
              </button>
            ))}
          </div>
          <Caption active={active} />
        </section>

        <section id="writing" className={s.writing}>
          <h2>Writing</h2>
          <ul>
            {posts.map((p) => (
              <li key={p.href}>
                <a href={p.href}>
                  <time dateTime={p.date}>{year(p.date)}</time>
                  <span>{p.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Foot />
    </div>
  )
}
