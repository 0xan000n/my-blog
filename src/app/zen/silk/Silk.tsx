'use client'

import { useEffect, useRef } from 'react'
import { Bodoni_Moda } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { TurningWorld, useTurning } from '@/components/zen/turning'
import { createCloth } from './cloth'
import s from './Silk.module.css'

const font = Bodoni_Moda({ subsets: ['latin'], display: 'swap' })

export function Silk() {
  const t = useTurning()
  const { active, turn, wheel } = t
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createCloth>>(null)

  useEffect(() => {
    if (!canvas.current || !wheel.current) return
    scene.current = createCloth(canvas.current, wheel.current, turn, prefersReducedMotion())
    return () => scene.current?.stop()
  }, [turn, wheel])
  useEffect(() => scene.current?.show(active ?? -1), [active])

  return (
    <TurningWorld
      t={t}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      verse={{
        text: 'All of this is strung on me, like pearls on one thread.',
        source: 'After the Bhagavad Gita, 7.7',
      }}
    />
  )
}
