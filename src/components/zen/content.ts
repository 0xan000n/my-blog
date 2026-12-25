// Everything the zen landing options say. Facts come from the live site (ankitb.xyz).
// Links are absolute so the options work the same in this repo and in a preview.
const SITE = 'https://ankitb.xyz'

export interface Identity {
  name: string
  line: string
  link?: { label: string; href: string }
}

/** Clockwise from the top of the wheel. Short words sit at 3 and 9 o'clock so phones fit. */
export const identities: Identity[] = [
  {
    name: 'Founder',
    line: 'Building dLogos, a coordination layer for dialogue. Before that, five years running Sapien.',
    link: { label: 'Visit dLogos', href: 'https://dlogos.xyz' },
  },
  {
    name: 'Builder',
    line: 'GhostHands, PodClip and other AI experiments, shipped fast and written up honestly.',
    link: { label: 'See the projects', href: `${SITE}/garage` },
  },
  {
    name: 'Investor',
    line: 'Angel investor in Gumroad, STAN, Personal AI, dLogos and The Interfold.',
    link: { label: 'See the investments', href: `${SITE}/investments` },
  },
  {
    name: 'Writer',
    line: 'Essays on the founder journey, technology and how we talk to each other.',
    link: { label: 'Read the writing', href: '#writing' },
  },
  {
    name: 'Podcaster',
    line: 'Host of A Tribe of One and The Sovereign Schoolbus.',
    link: { label: 'Listen', href: `${SITE}/podcasts` },
  },
  {
    name: 'Reader',
    line: 'The Master and His Emissary, Crime and Punishment, Project Hail Mary.',
    link: { label: 'See the bookshelf', href: `${SITE}/about` },
  },
  { name: 'Yogi', line: 'On the mat when I’m not building.' },
  { name: 'Husband', line: 'Time with my wife and the people I love.' },
]

export const intro = {
  name: 'Ankit Bhatia',
  line: 'Builder, founder, curious human.',
}

export interface Post {
  title: string
  date: string
  excerpt: string
  href: string
}

export const posts: Post[] = [
  {
    title: 'Towards Discourse Markets',
    date: '2026-06-26',
    excerpt:
      'How to pay down Epistemic Debt, the rise of the Dialogic Era, and why we are building dLogos.',
    href: `${SITE}/blog/towards-discourse-markets`,
  },
  {
    title: '46 Lessons I Learned from My First Startup',
    date: '2026-01-12',
    excerpt: 'Five years as co-founder and CEO of Sapien, organized by category.',
    href: `${SITE}/blog/46-lessons-from-first-startup`,
  },
  {
    title: 'Weaving the Web(3)',
    date: '2021-05-03',
    excerpt:
      'The internet’s original promise, the attention economy, and how Web3 can return value and information to people.',
    href: `${SITE}/blog/weaving-the-web-3`,
  },
  {
    title: 'The Tribe’s Dilemma',
    date: '2021-02-24',
    excerpt:
      'Why nearly every civilization collapses from the same root cause: the misalignment of values.',
    href: `${SITE}/blog/the-tribes-dilemma`,
  },
  {
    title: 'Bridging the Social Media Divide',
    date: '2020-08-25',
    excerpt:
      'How mass media evolved from print to algorithmic feeds, and why the next era has to run on different incentives.',
    href: `${SITE}/blog/bridging-the-social-media-divide`,
  },
  {
    title: 'So you want to build an “unstoppable” app?',
    date: '2019-10-28',
    excerpt: 'What “unstoppable” really means, and how to avoid destructive dApps.',
    href: `${SITE}/blog/so-you-want-to-build-an-unstoppable-app`,
  },
  {
    title: 'Artificial Intelligence: Benevolent Professor God',
    date: '2019-01-16',
    excerpt:
      'A response to Max Tegmark’s Life 3.0: what the goals of an artificial general intelligence ought to be.',
    href: `${SITE}/blog/artificial-intelligence-benevolent-professor-god`,
  },
  {
    title: 'Why we want to reinvent the social network on the Blockchain',
    date: '2017-11-21',
    excerpt: 'Democracy, privacy, and free speech online, and why we set out to rebuild it.',
    href: `${SITE}/blog/why-we-want-to-reinvent-the-social-network-on-the-blockchain`,
  },
]

export const topLinks = [
  { label: 'Writing', href: '#writing' },
  { label: 'Projects', href: `${SITE}/garage` },
  { label: 'About', href: `${SITE}/about` },
]

export const socials = [
  { label: 'X', href: 'https://x.com/0xAnkit' },
  { label: 'Substack', href: 'https://substack.com/@ankitbhatia' },
  { label: 'LinkedIn', href: 'https://linkedin.com/in/ankitxbhatia' },
  { label: 'GitHub', href: 'https://github.com/0xan000n/' },
]

export const options = [
  { slug: 'enso', name: 'Ensō', note: 'One brush stroke on white paper.' },
  { slug: 'garden', name: 'Raked garden', note: 'Each identity is a stone in the sand.' },
  { slug: 'breath', name: 'Breath', note: 'The wheel turns once per breath, over your ocean.' },
  { slug: 'spokes', name: 'Eight spokes', note: 'A saffron dharma wheel you can spin.' },
  { slug: 'moon', name: 'Moon phases', note: 'Eight phases around you, on a night sky.' },
  { slug: 'mantra', name: 'Mantra', note: 'Only words, circling slowly.' },
  { slug: 'watches', name: 'Eight watches', note: 'The sun travels around you. Each identity has its hour.' },
  { slug: 'nature', name: 'Eightfold nature', note: 'Fire, earth, water, air and space, alive behind you.' },
  { slug: 'worlds', name: 'Eight worlds', note: 'Each identity is a drop of glass with a whole world inside.' },
  { slug: 'clay', name: 'One clay', note: 'The same grains of light become a temple, a tree, a book.' },
  { slug: 'light', name: 'Room of light', note: 'A quiet room whose opening changes shape and colour.' },
  { slug: 'sunwheel', name: 'Sun wheel', note: 'A carved stone wheel that turns as the light moves over it.' },
  { slug: 'silk', name: 'One thread', note: 'Silk gathered around you, dyed and woven anew each time.' },
  { slug: 'ocean', name: 'Wave and ocean', note: 'The sea in your photo, carried on past its edge.' },
]

/** The options in the two groups they were asked for. */
export const optionSets = [
  { name: 'Zen', first: 1, options: options.slice(0, 6) },
  { name: 'Vedanta', first: 7, options: options.slice(6) },
]

/** "26 Jun 2026", read as a plain calendar date so it never shifts by time zone. */
export function formatDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export const year = (date: string) => date.slice(0, 4)
