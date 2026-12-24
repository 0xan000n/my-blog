'use client'

import { useState } from 'react'
import { Albert_Sans } from 'next/font/google'
import { Caption, Foot, Portrait, Top } from '@/components/zen/parts'
import { formatDate, identities, posts } from '@/components/zen/content'
import parts from '@/components/zen/parts.module.css'
import s from './Breath.module.css'

const font = Albert_Sans({ subsets: ['latin'], display: 'swap' })

export function Breath() {
  // Counts turns of the wheel. It only ever moves by the shortest way round.
  const [turn, setTurn] = useState(0)
  const [paused, setPaused] = useState(false)
  const active = ((turn % 8) + 8) % 8

  const choose = (i: number) => {
    const ahead = (i - active + 8) % 8
    setTurn(turn + (ahead > 4 ? ahead - 8 : ahead))
    setPaused(true)
  }

  return (
    <div id="top" className={`${s.page} ${font.className}`}>
      <Top />
      <main>
        <section
          className={`${parts.hero} ${s.hero}`}
          data-paused={paused || undefined}
          style={{ '--turn': `${turn * -45}deg` } as React.CSSProperties}
        >
          <div className={s.stage}>
            {[0, 1, 2, 3].map((n) => (
              <span
                key={n}
                className={s.ring}
                style={{ '--n': n } as React.CSSProperties}
                aria-hidden="true"
                onAnimationIteration={n === 0 ? () => setTurn((t) => t + 1) : undefined}
              />
            ))}
            <Portrait className={s.portrait} />
            <div className={s.wheel}>
              {identities.map((id, i) => (
                <button
                  key={id.name}
                  type="button"
                  className={s.word}
                  style={{ '--a': `${i * 45}deg` } as React.CSSProperties}
                  aria-pressed={active === i}
                  onClick={() => choose(i)}
                >
                  <span>{id.name}</span>
                </button>
              ))}
            </div>
          </div>
          <Caption active={active} live={paused} />
          <button type="button" className={s.pause} onClick={() => setPaused(!paused)}>
            {paused ? 'Breathe' : 'Pause'}
          </button>
          <div className={s.sea} aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <svg key={n} viewBox="0 0 2400 120" preserveAspectRatio="none">
                <path d="M0 40C150 10 300 10 450 36S750 66 900 40 1080 14 1200 40C1350 10 1500 10 1650 36S1950 66 2100 40 2280 14 2400 40V120H0Z" />
              </svg>
            ))}
          </div>
        </section>

        <section id="writing" className={s.writing}>
          <h2>Writing</h2>
          <ul>
            {posts.map((p) => (
              <li key={p.href}>
                <a href={p.href}>
                  <h3>{p.title}</h3>
                  <p>{p.excerpt}</p>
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
