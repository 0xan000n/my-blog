'use client'

import { useEffect, useRef, useState } from 'react'
import { Marcellus, Mukta } from 'next/font/google'
import { Caption, Foot, Portrait, RimWord, Top, prefersReducedMotion, rimPath } from '@/components/zen/parts'
import { formatDate, identities, posts } from '@/components/zen/content'
import parts from '@/components/zen/parts.module.css'
import s from './Spokes.module.css'

const display = Marcellus({ weight: '400', subsets: ['latin'], variable: '--display', display: 'swap' })
const body = Mukta({ weight: ['400', '500'], subsets: ['latin'], display: 'swap' })

const STEP = 45
const toIndex = (angle: number) => (((Math.round(-angle / STEP) % 8) + 8) % 8)

/** A wheel you can spin by hand. It coasts, then settles with one word at the top. */
function useSpin() {
  const stage = useRef<HTMLDivElement>(null)
  const wheel = useRef<SVGGElement>(null)
  const angle = useRef(0)
  const frame = useRef(0)
  const moved = useRef(false)
  const [active, setActive] = useState(0)

  const show = (a: number) => {
    angle.current = a
    wheel.current?.setAttribute('transform', `rotate(${a.toFixed(3)})`)
    setActive(toIndex(a))
  }

  const settle = (target: number) => {
    cancelAnimationFrame(frame.current)
    if (prefersReducedMotion()) return show(target)
    const from = angle.current
    const length = Math.min(2400, 700 + Math.abs(target - from) * 7)
    const began = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / length))
      show(from + (target - from) * (1 - (1 - t) ** 3))
      if (t < 1) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  const select = (i: number) => {
    if (moved.current) return
    const base = -i * STEP
    settle(base + 360 * Math.round((angle.current - base) / 360))
  }

  useEffect(() => {
    const el = stage.current
    if (!el) return
    let last = 0
    let lastTime = 0
    let speed = 0
    let travelled = 0
    let held = false

    const angleAt = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      return (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180) / Math.PI
    }
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      cancelAnimationFrame(frame.current)
      held = true
      moved.current = false
      travelled = speed = 0
      last = angleAt(e)
      lastTime = e.timeStamp
    }
    const move = (e: PointerEvent) => {
      if (!held) return
      const now = angleAt(e)
      const delta = ((now - last + 540) % 360) - 180
      const dt = Math.max(1, e.timeStamp - lastTime)
      speed = speed * 0.6 + (delta / dt) * 0.4
      last = now
      lastTime = e.timeStamp
      travelled += Math.abs(delta)
      if (travelled > 3) moved.current = true
      if (moved.current) show(angle.current + delta)
    }
    const up = (e: PointerEvent) => {
      if (!held) return
      held = false
      const coast = e.timeStamp - lastTime > 90 ? 0 : speed * 320
      settle(Math.round((angle.current + coast) / STEP) * STEP)
      // The click that ends a drag must not also select a word.
      setTimeout(() => (moved.current = false), 0)
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(frame.current)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    // Everything the handlers touch lives in refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { stage, wheel, active, select }
}

export function Spokes() {
  const { stage, wheel, active, select } = useSpin()

  return (
    <div id="top" className={`${s.page} ${body.className} ${display.variable}`}>
      <Top />
      <main>
        <section className={`${parts.hero} ${s.hero}`}>
          <div ref={stage} className={s.stage}>
            <svg viewBox="-306 -306 612 612" className={s.svg}>
              <defs>
                <path id="spokes-rim" d={rimPath(247)} />
              </defs>
              <g ref={wheel}>
                <circle r="257" className={s.band} />
                <circle r="296" className={s.line} />
                <circle r="219" className={s.line} />
                <circle r="209" className={s.line} />
                {identities.map((id, i) => (
                  <g key={id.name} transform={`rotate(${i * 45 + 22.5})`}>
                    <path className={s.spoke} d="M-4 -128C-13 -150 -3 -164 -3 -176C-3 -186 -9 -196 -12 -210H12C9 -196 3 -186 3 -176C3 -164 13 -150 4 -128Z" />
                    <circle cy="-257" r="5" className={s.stud} />
                    <circle cy="-300" r="6" className={s.knob} />
                  </g>
                ))}
                <circle r="124" className={s.hub} />
                {identities.map((id, i) => (
                  <RimWord
                    key={id.name}
                    index={i}
                    pathId="spokes-rim"
                    active={active === i}
                    onSelect={select}
                    className={s.word}
                  />
                ))}
              </g>
            </svg>
            <Portrait className={s.portrait} />
          </div>
          <Caption active={active} />
        </section>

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
      </main>
      <Foot />
    </div>
  )
}
