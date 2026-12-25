'use client'

import { useEffect, useRef } from 'react'
import { Newsreader } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { TurningWorld, useTurning } from '@/components/zen/turning'
import { createWorlds } from './scenes'
import s from './Worlds.module.css'

const font = Newsreader({ subsets: ['latin'], axes: ['opsz'], display: 'swap' })

export function Worlds() {
  const t = useTurning()
  const { active, turn, wheel } = t
  const canvas = useRef<HTMLCanvasElement>(null)
  const worlds = useRef<ReturnType<typeof createWorlds>>(null)

  useEffect(() => {
    if (!canvas.current || !wheel.current) return
    worlds.current = createWorlds(canvas.current, wheel.current, turn, prefersReducedMotion())
    return () => worlds.current?.stop()
  }, [turn, wheel])
  useEffect(() => worlds.current?.show(active ?? -1), [active])

  return (
    <TurningWorld
      t={t}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      verse={{
        text: 'One self lives in every being. It is seen as one and as many, like the moon in water.',
        source: 'After the Brahmabindu Upanishad, 12',
      }}
    />
  )
}
