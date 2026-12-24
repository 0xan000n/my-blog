import Image from 'next/image'
import Link from 'next/link'
import { options } from '@/components/zen/content'
import s from './page.module.css'

/** Side-by-side overview for picking a direction. */
export default function ZenOptions() {
  return (
    <main className={s.page}>
      <h1>Six zen landing pages</h1>
      <p>Open one, then press 1 to 6 to flip between them.</p>
      <ol>
        {options.map((o, i) => (
          <li key={o.slug}>
            <Link href={`/zen/${o.slug}`}>
              <Image src={`/zen/${o.slug}.webp`} alt="" width={1280} height={800} unoptimized />
              <h2>
                {i + 1}. {o.name}
              </h2>
              <p>{o.note}</p>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  )
}
