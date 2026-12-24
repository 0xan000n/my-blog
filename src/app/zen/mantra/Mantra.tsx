'use client'

import { useState } from 'react'
import { Zen_Kaku_Gothic_New } from 'next/font/google'
import { Caption, Foot, Portrait, RimWord, Top, rimPath } from '@/components/zen/parts'
import { identities, posts, year } from '@/components/zen/content'
import parts from '@/components/zen/parts.module.css'
import s from './Mantra.module.css'

const font = Zen_Kaku_Gothic_New({ weight: ['400', '500'], subsets: ['latin'], display: 'swap' })

export function Mantra() {
  const [active, setActive] = useState<number | null>(null)

  return (
    <div id="top" className={`${s.page} ${font.className}`}>
      <Top />
      <main>
        <section className={`${parts.hero} ${s.hero}`}>
          <div className={s.stage}>
            <svg viewBox="-300 -300 600 600" className={s.ring} data-still={active !== null || undefined}>
              <defs>
                <path id="mantra-ring" d={rimPath(254)} />
              </defs>
              {identities.map((id, i) => (
                <RimWord
                  key={id.name}
                  index={i}
                  pathId="mantra-ring"
                  active={active === i}
                  onSelect={(n) => setActive(active === n ? null : n)}
                  className={s.word}
                />
              ))}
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
                  {p.title} <time dateTime={p.date}>{year(p.date)}</time>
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
