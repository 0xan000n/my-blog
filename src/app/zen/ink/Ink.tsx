'use client'

import { useEffect, useRef } from 'react'
import { Shippori_Mincho } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { TurningWorld, useTurning } from '@/components/zen/turning'
import { createWash } from './wash'
import s from './Ink.module.css'

const font = Shippori_Mincho({ subsets: ['latin'], display: 'swap', weight: ['500', '600'] })

export function Ink() {
  const t = useTurning()
  const { active, turn, wheel } = t
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createWash>>(null)

  useEffect(() => {
    if (!canvas.current || !wheel.current) return
    scene.current = createWash(canvas.current, wheel.current, turn, prefersReducedMotion())
    return () => scene.current?.stop()
  }, [turn, wheel])
  useEffect(() => scene.current?.show(active ?? -1), [active])

  return (
    <TurningWorld
      t={t}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      verse={{
        text: 'Salt dissolved in water is nowhere to be seen, yet every sip tastes of it. You are like that.',
        source: 'After the Chandogya Upanishad, 6.13',
      }}
    />
  )
}
