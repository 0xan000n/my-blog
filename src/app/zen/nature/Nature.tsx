'use client'

import { useEffect, useRef } from 'react'
import { Hanken_Grotesk } from 'next/font/google'
import { prefersReducedMotion } from '@/components/zen/parts'
import { useIdentity, World } from '@/components/zen/vedanta'
import { createField } from './field'
import s from './Nature.module.css'

const font = Hanken_Grotesk({ subsets: ['latin'], display: 'swap' })

/** Matches the order of the shader's modes. */
const elements = ['Ego', 'Fire', 'Earth', 'Mind', 'Space', 'Intellect', 'Air', 'Water']

export function Nature() {
  const wheel = useIdentity()
  const { active } = wheel
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const field = useRef<ReturnType<typeof createField>>(null)

  useEffect(() => {
    if (!canvas.current || !stage.current) return
    field.current = createField(canvas.current, stage.current, prefersReducedMotion())
    return () => field.current?.stop()
  }, [])
  useEffect(() => field.current?.show(active ?? -1), [active])

  return (
    <World
      wheel={wheel}
      className={`${font.className} ${s.page}`}
      canvas={canvas}
      stage={stage}
      note={active === null ? null : elements[active]}
      verse={{
        text: 'Earth, water, fire, air, space, mind, intellect, ego: one nature, divided eight ways.',
        source: 'After the Bhagavad Gita, 7.4',
      }}
    />
  )
}
