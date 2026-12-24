'use client'

import { useEffect, useRef } from 'react'
import { Spectral } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { useIdentity, World } from '@/components/zen/vedanta'
import { createSky } from './sky'
import s from './Watches.module.css'

const font = Spectral({ weight: ['300', '400'], subsets: ['latin'], display: 'swap' })

/** Noon at the top of the wheel, sunset to the right, midnight below, dawn to the left. */
const hours = ['Noon', 'Three in the afternoon', 'Sunset', 'Nine at night', 'Midnight', 'Three in the morning', 'Daybreak', 'Nine in the morning']
const DAWN = 6

export function Watches() {
  const wheel = useIdentity()
  const { active } = wheel
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const sky = useRef<ReturnType<typeof createSky>>(null)

  useEffect(() => {
    if (!canvas.current || !stage.current) return
    sky.current = createSky(canvas.current, stage.current, DAWN, prefersReducedMotion())
    return () => sky.current?.stop()
  }, [])
  useEffect(() => sky.current?.show(active ?? DAWN), [active])

  return (
    <World
      wheel={wheel}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      stage={stage}
      note={active === null ? null : hours[active]}
      verse={{
        text: 'Days, months and ages come and go. Awareness neither rises nor sets.',
        source: 'After the Panchadashi, 1.7',
      }}
    >
      <div className={s.orbit} aria-hidden="true" />
    </World>
  )
}
