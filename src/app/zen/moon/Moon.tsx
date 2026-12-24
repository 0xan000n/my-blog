'use client'

import { useId, useState } from 'react'
import { Spectral } from 'next/font/google'
import { Caption, Foot, Portrait, Top } from '@/components/zen/parts'
import { formatDate, identities, posts } from '@/components/zen/content'
import parts from '@/components/zen/parts.module.css'
import s from './Moon.module.css'

const font = Spectral({ weight: ['300', '400'], subsets: ['latin'], display: 'swap' })

const SYNODIC_MONTH = 29.530588853
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)
const NAMES = [
  'new moon',
  'waxing crescent',
  'first quarter moon',
  'waxing gibbous',
  'full moon',
  'waning gibbous',
  'last quarter moon',
  'waning crescent',
]

/** 0 is new, 0.5 is full. Good to within about half a day, measured at noon UTC. */
function phaseOn(date: string) {
  const days = (Date.parse(`${date}T12:00:00Z`) - KNOWN_NEW_MOON) / 86400000
  return (days / SYNODIC_MONTH) % 1
}

/** The sunlit part of a unit-50 disc: one limb, then back along the terminator. */
function litPath(phase: number) {
  const waning = phase > 0.5
  const p = waning ? 1 - phase : phase
  const bulge = (Math.cos(2 * Math.PI * p) * 50).toFixed(2)
  const gibbous = p > 0.25
  const limb = waning ? 0 : 1
  const back = gibbous === waning ? 0 : 1
  return `M0 -50A50 50 0 0 ${limb} 0 50A${Math.abs(Number(bulge))} 50 0 0 ${back} 0 -50Z`
}

function MoonDisc({ phase, full = false }: { phase: number; full?: boolean }) {
  const id = useId()
  const surface = (
    <>
      <circle r="50" fill="#e9e7e1" />
      <g fill="#d2d0c9">
        <path d="M-30 -22C-22 -36 -6 -34 -4 -24S-14 -8 -24 -8 -34 -14 -30 -22Z" />
        <path d="M4 -26C12 -34 24 -28 24 -20S12 -10 6 -14 0 -22 4 -26Z" />
        <path d="M-36 2C-28 -4 -14 0 -14 10S-24 26 -32 20 -42 8 -36 2Z" />
        <path d="M22 -6C30 -10 38 -4 36 4S24 10 20 6 18 -4 22 -6Z" />
        <path d="M-6 26C0 20 10 24 8 30S-8 34 -6 26Z" />
      </g>
      <circle cx="16" cy="28" r="4" fill="#f8f7f3" />
      <circle cx="-8" cy="6" r="3" fill="#f8f7f3" />
    </>
  )
  return (
    <svg viewBox="-52 -52 104 104" className={s.disc} aria-hidden="true">
      <clipPath id={id}>
        <path d={litPath(phase)} />
      </clipPath>
      <circle r="49.5" fill="#26282b" stroke="#4a4d51" strokeWidth="1" />
      <g clipPath={`url(#${id})`}>{surface}</g>
      <g className={s.full} data-on={full || undefined}>
        {surface}
      </g>
    </svg>
  )
}

/** A few fixed stars: x%, y%, size. */
const STARS = [
  [8, 22, 2], [15, 63, 1.5], [21, 38, 1], [27, 12, 1.5], [12, 84, 1], [33, 78, 1.5],
  [70, 10, 1], [79, 30, 2], [88, 17, 1.5], [92, 55, 1], [83, 72, 2], [74, 88, 1], [96, 82, 1.5], [4, 47, 1],
]

export function Moon() {
  const [active, setActive] = useState<number | null>(null)

  return (
    <div id="top" className={`${s.page} ${font.className}`}>
      <Top />
      <main>
        <section className={`${parts.hero} ${s.hero}`}>
          {STARS.map(([x, y, d]) => (
            <i key={`${x}-${y}`} className={s.star} style={{ left: `${x}%`, top: `${y}%`, width: d, height: d }} />
          ))}
          <div className={s.stage}>
            <Portrait className={s.portrait} />
            {identities.map((id, i) => (
              <button
                key={id.name}
                type="button"
                className={s.moon}
                style={{ '--a': `${i * 45}deg` } as React.CSSProperties}
                aria-pressed={active === i}
                onClick={() => setActive(active === i ? null : i)}
              >
                <MoonDisc phase={(0.5 + i / 8) % 1} full={active === i} />
                <span>{id.name}</span>
              </button>
            ))}
          </div>
          <Caption active={active} />
        </section>

        <section id="writing" className={s.writing}>
          <h2>Writing</h2>
          <p>Each post sits beside the moon it was published under.</p>
          <ul>
            {posts.map((p) => {
              const phase = phaseOn(p.date)
              return (
                <li key={p.href}>
                  <a href={p.href}>
                    <MoonDisc phase={phase} />
                    <div>
                      <h3>{p.title}</h3>
                      <p>
                        <time dateTime={p.date}>{formatDate(p.date)}</time>, {NAMES[Math.round(phase * 8) % 8]}
                      </p>
                    </div>
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      </main>
      <Foot />
    </div>
  )
}
