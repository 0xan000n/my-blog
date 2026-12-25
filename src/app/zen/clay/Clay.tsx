'use client'

import { useEffect, useRef } from 'react'
import { Instrument_Sans } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { TurningWorld, useTurning } from '@/components/zen/turning'
import { createPoints } from './points'
import s from './Clay.module.css'

const font = Instrument_Sans({ subsets: ['latin'], display: 'swap' })

export function Clay() {
  const t = useTurning()
  const { active, turn, wheel } = t
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createPoints>>(null)

  useEffect(() => {
    if (!canvas.current || !wheel.current) return
    scene.current = createPoints(canvas.current, wheel.current, turn, prefersReducedMotion())
    return () => scene.current?.stop()
  }, [turn, wheel])
  useEffect(() => scene.current?.show(active ?? -1), [active])

  return (
    <TurningWorld
      t={t}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      verse={{
        text: 'Know one lump of clay and you know everything made of clay. The forms differ only in name.',
        source: 'After the Chandogya Upanishad, 6.1.4',
      }}
    />
  )
}
