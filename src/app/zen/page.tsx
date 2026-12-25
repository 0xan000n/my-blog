import Image from 'next/image'
import Link from 'next/link'
import { optionSets } from '@/components/zen/content'
import s from './page.module.css'

/** Side-by-side overview for picking a direction. */
export default function ZenOptions() {
  return (
    <main className={s.page}>
      <h1>Fourteen landing pages</h1>
      <p>Open one, then use the left and right arrow keys to flip between them.</p>
      {optionSets.map((set) => (
        <section key={set.name}>
          <h2>{set.name}</h2>
          <ol>
            {set.options.map((o, i) => (
              <li key={o.slug}>
                <Link href={`/zen/${o.slug}`}>
                  <Image src={`/zen/${o.slug}.webp`} alt="" width={1280} height={800} unoptimized />
                  <h3>
                    {set.first + i}. {o.name}
                  </h3>
                  <p>{o.note}</p>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  )
}
