'use client'

import { useEffect, useRef } from 'react'
import { Albert_Sans } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { TurningWorld, useTurning } from '@/components/zen/turning'
import { createRoom } from './room'
import s from './Light.module.css'

const font = Albert_Sans({ subsets: ['latin'], display: 'swap' })

export function Light() {
  const t = useTurning()
  const { active, turn, wheel } = t
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createRoom>>(null)

  useEffect(() => {
    if (!canvas.current || !wheel.current) return
    scene.current = createRoom(canvas.current, wheel.current, turn, prefersReducedMotion())
    return () => scene.current?.stop()
  }, [turn, wheel])
  useEffect(() => scene.current?.show(active ?? -1), [active])

  return (
    <TurningWorld
      t={t}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      layout="centre"
      verse={{
        text: 'Everything shines only after that light. By it, all of this is lit.',
        source: 'After the Katha Upanishad, 2.2.15',
      }}
    />
  )
}
