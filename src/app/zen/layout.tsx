import type { Metadata } from 'next'
import { Switcher } from '@/components/zen/Switcher'

export const metadata: Metadata = {
  title: 'Zen landing options',
  robots: { index: false, follow: false },
}

export default function ZenLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Switcher />
    </>
  )
}
