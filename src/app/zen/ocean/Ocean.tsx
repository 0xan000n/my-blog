'use client'

import { useEffect, useRef } from 'react'
import { Hanken_Grotesk } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { TurningWorld, useTurning } from '@/components/zen/turning'
import { createWater } from './water'
import s from './Ocean.module.css'

const font = Hanken_Grotesk({ subsets: ['latin'], display: 'swap' })

export function Ocean() {
  const t = useTurning()
  const { active, turn, wheel } = t
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createWater>>(null)

  useEffect(() => {
    if (!canvas.current || !wheel.current) return
    scene.current = createWater(canvas.current, wheel.current, turn, prefersReducedMotion())
    return () => scene.current?.stop()
  }, [turn, wheel])
  useEffect(() => scene.current?.show(active ?? -1), [active])

  return (
    <TurningWorld
      t={t}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      verse={{
        text: 'Rivers flow into the sea and lose name and form. What remains is the sea.',
        source: 'After the Mundaka Upanishad, 3.2.8',
      }}
    />
  )
}
