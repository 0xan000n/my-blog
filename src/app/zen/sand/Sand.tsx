'use client'

import { useEffect, useRef } from 'react'
import { Albert_Sans } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { TurningWorld, useTurning } from '@/components/zen/turning'
import { createGrains } from './grains'
import s from './Sand.module.css'

const font = Albert_Sans({ subsets: ['latin'], display: 'swap' })

export function Sand() {
  const t = useTurning()
  const { active, turn, wheel } = t
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createGrains>>(null)

  useEffect(() => {
    if (!canvas.current || !wheel.current) return
    scene.current = createGrains(canvas.current, wheel.current, turn, prefersReducedMotion())
    return () => scene.current?.stop()
  }, [turn, wheel])
  useEffect(() => scene.current?.show(active ?? -1), [active])

  return (
    <TurningWorld
      t={t}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      verse={{
        text: 'A banyan stands in a seed too fine to see. So does everything that is, and so do you.',
        source: 'After the Chandogya Upanishad, 6.12',
      }}
    />
  )
}
