'use client'

import { useEffect, useRef, useState } from 'react'
import { Zen_Maru_Gothic } from 'next/font/google'
import { Caption, Foot, Portrait, Top, prefersReducedMotion } from '@/components/zen/parts'
import { formatDate, identities, posts } from '@/components/zen/content'
import { createSand } from './sand'
import parts from '@/components/zen/parts.module.css'
import s from './Garden.module.css'

const font = Zen_Maru_Gothic({ weight: ['400', '500'], subsets: ['latin'], display: 'swap' })

/** Stone sizes, uneven on purpose. */
const SIZES = [1, 0.78, 1.1, 0.86, 1.04, 0.74, 0.96, 0.84]

function useGarden(active: number | null) {
  const hero = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const awake = useRef<number[]>(Array(8).fill(0))
  const render = useRef<() => void>(() => {})

  useEffect(() => {
    if (!hero.current || !canvas.current || !stage.current) return
    const heroEl = hero.current
    const stageEl = stage.current
    const draw = createSand(canvas.current)
    if (!draw) return

    render.current = () => {
      const a = heroEl.getBoundingClientRect()
      const b = stageEl.getBoundingClientRect()
      const size = b.width
      const mid: [number, number] = [b.left - a.left + size / 2, b.top - a.top + size / 2]
      draw({
        width: a.width,
        height: a.height,
        mid,
        ring: size * 0.5,
        inner: size * 0.17,
        gap: Math.max(8, size * 0.0185),
        stones: SIZES.flatMap((k, i) => [
          mid[0] + Math.sin((i * Math.PI) / 4) * size * 0.36,
          mid[1] - Math.cos((i * Math.PI) / 4) * size * 0.36,
          k * size * 0.043,
        ]),
        awake: awake.current,
      })
    }
    const observer = new ResizeObserver(() => render.current())
    observer.observe(heroEl)
    return () => observer.disconnect()
  }, [])

  // Ripples spread around the chosen stone and settle around the last one.
  useEffect(() => {
    let frame = 0
    const jump = prefersReducedMotion()
    const tick = () => {
      let moving = false
      awake.current = awake.current.map((v, i) => {
        const target = i === active ? 1 : 0
        if (jump || Math.abs(target - v) < 0.004) return target
        moving = true
        return v + (target - v) * 0.07
      })
      render.current()
      if (moving) frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [active])

  return { hero, canvas, stage }
}

export function Garden() {
  const [active, setActive] = useState<number | null>(null)
  const { hero, canvas, stage } = useGarden(active)

  return (
    <div id="top" className={`${s.page} ${font.className}`}>
      <Top />
      <main>
        <section ref={hero} className={`${parts.hero} ${s.hero}`}>
          <canvas ref={canvas} className={s.sand} aria-hidden="true" />
          <div ref={stage} className={s.stage}>
            <Portrait className={s.portrait} />
            {identities.map((id, i) => (
              <button
                key={id.name}
                type="button"
                className={s.stone}
                style={{ '--a': `${i * 45}deg` } as React.CSSProperties}
                aria-pressed={active === i}
                onClick={() => setActive(active === i ? null : i)}
              >
                <span>{id.name}</span>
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
                  <span>{p.title}</span>
                  <time dateTime={p.date}>{formatDate(p.date)}</time>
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
