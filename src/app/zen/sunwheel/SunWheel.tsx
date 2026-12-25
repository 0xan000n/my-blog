'use client'

import { useEffect, useRef } from 'react'
import { Marcellus } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { TurningWorld, useTurning } from '@/components/zen/turning'
import { createStone } from './stone'
import s from './SunWheel.module.css'

const font = Marcellus({ weight: '400', subsets: ['latin'], display: 'swap' })

export function SunWheel() {
  const t = useTurning()
  const { active, turn, wheel } = t
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createStone>>(null)

  useEffect(() => {
    if (!canvas.current || !wheel.current) return
    scene.current = createStone(canvas.current, wheel.current, turn, prefersReducedMotion())
    return () => scene.current?.stop()
  }, [turn, wheel])
  useEffect(() => scene.current?.show(active ?? -1), [active])

  return (
    <TurningWorld
      t={t}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      verse={{
        text: 'Where the hub meets the spokes, everything comes to rest. Know the one at the centre.',
        source: 'After the Prashna Upanishad, 6.6',
      }}
    />
  )
}
