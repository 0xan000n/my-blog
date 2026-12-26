'use client'

import { useEffect, useRef } from 'react'
import { Marcellus } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { TurningWorld, useTurning } from '@/components/zen/turning'
import { createLeaf } from './leaf'
import s from './Gold.module.css'

const font = Marcellus({ subsets: ['latin'], display: 'swap', weight: '400' })

export function Gold() {
  const t = useTurning()
  const { active, turn, wheel } = t
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createLeaf>>(null)

  useEffect(() => {
    if (!canvas.current || !wheel.current) return
    scene.current = createLeaf(canvas.current, wheel.current, turn, prefersReducedMotion())
    return () => scene.current?.stop()
  }, [turn, wheel])
  useEffect(() => scene.current?.show(active ?? -1), [active])

  return (
    <TurningWorld
      t={t}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      verse={{
        text: 'Know one nugget of gold and you know everything made of gold. The forms differ only in name.',
        source: 'After the Chandogya Upanishad, 6.1.5',
      }}
    />
  )
}
