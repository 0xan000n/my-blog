/** Nine forms made from the same points. Each point is x, y, z and a tone from 0 to 1. */

type Point = [number, number, number, number]
type Form = (i: number, n: number) => Point

let seed = 7
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
const TAU = Math.PI * 2
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(TAU * rnd())
const wave = (x: number, y: number) => Math.sin(x * 2.1 + 0.7 * Math.sin(y * 1.7)) * 0.6 + Math.sin(y * 3.3 + x) * 0.4

/** The lump of clay itself. */
const lump: Form = () => {
  const y = rnd() * 2 - 1
  const a = rnd() * TAU
  const q = Math.sqrt(1 - y * y)
  const r = 0.3 + 0.03 * wave(a * 1.5, y * 4) + 0.012 * gauss() + (rnd() < 0.12 ? rnd() * 0.3 : 0)
  return [r * q * Math.cos(a), r * y, r * q * Math.sin(a), 0.5 + 0.5 * y]
}

/** Sunrise over open ground. */
const sunrise: Form = () => {
  const u = rnd()
  if (u < 0.42) {
    const z = 0.9 - 2.9 * rnd() ** 1.2
    const x = (rnd() * 2 - 1) * (1.15 - z * 0.42)
    const row = Math.round(z * 24) / 24
    return [x, -0.27 + 0.055 * wave(x * 3 + row, row * 2.4) + 0.02 * Math.sin(x * 11 + row * 7), row + 0.004 * gauss(), 0.15 + 0.35 * rnd()]
  }
  if (u < 0.55) {
    const a = rnd() * TAU
    return [(0.265 + 0.006 * gauss()) * Math.cos(a), 0.0 + (0.265 + 0.006 * gauss()) * Math.sin(a), 0.02 * gauss(), 1]
  }
  const k = Math.floor(rnd() * 72)
  const a = (k / 72) * Math.PI * 1.24 - Math.PI * 0.12
  const reach = k % 2 ? 0.5 : k % 4 ? 0.72 : 1.05
  const r = 0.31 + reach * rnd() ** 1.5
  return [r * Math.cos(a), r * Math.sin(a), -0.12 * r + 0.004 * gauss(), 1 - 0.65 * ((r - 0.31) / reach)]
}

/** A temple, with the portrait where the sanctum would be. */
const TIERS = 15
const temple: Form = () => {
  const u = rnd()
  const finial = u < 0.03
  if (finial) {
    const y = rnd()
    const r = 0.034 * Math.sin(Math.PI * Math.min(1, y * 1.15)) + 0.003
    const a = rnd() * TAU
    return [r * Math.cos(a) * 0.8, (0.49 + y * 0.12) * 0.8, r * Math.sin(a) * 0.8, 1]
  }
  let k = Math.floor(rnd() ** 1.35 * TIERS)
  if (u < 0.2) k = -1
  const v = Math.max(0, k) / TIERS
  const half = k < 0 ? 0.74 : 0.6 * (1 - v ** 1.55) + 0.05
  const height = k < 0 ? 0.085 : 0.062
  const y0 = k < 0 ? -0.5 : -0.415 + v * 0.9
  const side = Math.floor(rnd() * 4)
  let s = rnd() * 2 - 1
  // Projecting bays, the way a shikhara steps out at its centre.
  const bay = Math.abs(s) < 0.34 ? 1.1 : Math.abs(s) < 0.67 ? 1.045 : 1
  const edge = rnd()
  let y = edge < 0.3 ? 0 : edge < 0.62 ? 0.8 : rnd() * 0.8
  if (edge > 0.62) s = Math.round(s * 13) / 13
  if (k < 0) y = edge < 0.75 ? Math.round(rnd() * 3) / 3 : y
  const x = half * s
  const z = half * bay
  const p = [
    [x, z],
    [z, -x],
    [-x, -z],
    [-z, x],
  ][side]
  return [(p[0] + 0.0015 * gauss()) * 0.8, (y0 + y * height) * 0.8, (p[1] + 0.0015 * gauss()) * 0.8, 0.15 + 0.7 * v + 0.15 * rnd()]
}

/** A tree: trunk, crown and roots, grown once by splitting. */
interface Limb {
  a: number[]
  b: number[]
  r: number
  w: number
}
const grown: { limbs: Limb[]; tips: number[][]; total: number } = { limbs: [], tips: [], total: 0 }
function grow(a: number[], dir: number[], len: number, r: number, depth: number, root: boolean) {
  const b = a.map((v, i) => v + dir[i] * len)
  const w = len * (0.25 + r * 55)
  grown.total += w
  grown.limbs.push({ a, b, r, w: grown.total })
  if (depth === 0) {
    if (!root) grown.tips.push(b)
    return
  }
  const n = depth > 5 ? 4 : rnd() < 0.35 ? 3 : 2
  const spin = rnd() * TAU
  for (let i = 0; i < n; i++) {
    const phi = spin + (i / n) * TAU + rnd() * 0.5
    const open = (root ? 0.55 : depth > 5 ? 0.92 : 0.5) + rnd() * 0.22
    const d = [dir[0] + Math.cos(phi) * open, dir[1] * (root ? 0.75 : 0.9) + (root ? -0.02 : 0.1) + Math.sin(phi) * open * 0.35, dir[2] + Math.sin(phi) * open]
    const m = Math.hypot(...d)
    grow(b, d.map((v) => v / m), len * (0.78 + rnd() * 0.12), r * 0.66, depth - 1, root)
  }
}
const tree: Form = (i) => {
  if (!grown.limbs.length) {
    grow([0, -0.46, 0], [0, 1, 0], 0.215, 0.05, 7, false)
    grow([0, -0.44, 0], [0, -1, 0], 0.05, 0.055, 6, true)
  }
  if (i % 9 < 4) {
    const t = grown.tips[Math.floor(rnd() * grown.tips.length)]
    return [t[0] + 0.026 * gauss(), t[1] + 0.022 * gauss(), t[2] + 0.026 * gauss(), 0.65 + 0.35 * rnd()]
  }
  const pick = rnd() * grown.total
  let lo = 0
  let hi = grown.limbs.length - 1
  while (lo < hi) {
    const m = (lo + hi) >> 1
    if (grown.limbs[m].w < pick) lo = m + 1
    else hi = m
  }
  const l = grown.limbs[lo]
  const u = rnd()
  const a = rnd() * TAU
  const r = l.r * (1 - 0.34 * u)
  return [l.a[0] + (l.b[0] - l.a[0]) * u + r * Math.cos(a), l.a[1] + (l.b[1] - l.a[1]) * u + 0.3 * r * Math.sin(a * 2), l.a[2] + (l.b[2] - l.a[2]) * u + r * Math.sin(a), 0.3 * rnd()]
}

/** Handwriting on a long curved sheet. Each stroke is a loop; some rise, some fall. */
const loops = Array.from({ length: 997 }, (_, i) => {
  const v = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1
  return v < 0.16 ? 2.5 : v < 0.26 ? -1.9 : v < 0.5 ? 0.62 : 1
})
const script: Form = (i, n) => {
  const line = Math.floor(rnd() * 15)
  const u = rnd() * 2 - 1
  const w = (u + 1) * 58 + line * 37
  const k = Math.floor(w)
  const f = w - k
  if (Math.sin(k * 0.62 + line) + 0.6 * Math.sin(k * 1.37 + line * 2.3) < -0.72 && rnd() < 0.96) return script(i, n)
  const tall = loops[(k * 7 + line * 131) % 997]
  const y = 0.0105 * (1 - Math.cos(f * TAU)) * tall
  const x = u * 1.12 - 0.0095 * Math.sin(f * TAU) + y * 0.42
  const bend = 0.42 * u * u - 0.22 + 0.06 * Math.sin(u * 3 + line * 0.22)
  return [x, 0.5 - line * 0.073 + y + 0.03 * Math.sin(u * 2.4 + 0.6), bend + 0.001 * gauss(), 0.35 + 0.65 * rnd()]
}

/** A voice spreading over still water. */
const ripple: Form = () => {
  const k = Math.floor(rnd() ** 0.62 * 64) + 5
  const r = k * 0.0235
  const a = rnd() * TAU
  const h = 0.12 * Math.cos(r * 24) * Math.exp(-r * 1.25)
  const [x, z] = [r * Math.cos(a), r * Math.sin(a)]
  const tilt = 0.98
  return [x, h * Math.cos(tilt) - z * Math.sin(tilt) * 0.72, z * Math.cos(tilt) + h * Math.sin(tilt), 0.5 + 0.5 * Math.cos(r * 24)]
}

/** An open book, its pages caught mid-turn. */
const book: Form = () => {
  const sheet = Math.floor(rnd() * 15)
  const f = sheet / 14
  const a = Math.PI * (0.06 + 0.88 * f)
  const part = rnd()
  let s = 1
  let z = rnd() * 2 - 1
  if (part < 0.16) s = 1
  else if (part < 0.36) {
    s = rnd()
    z = z < 0 ? -1 : 1
  } else {
    // Lines of print, each stopping at its own length.
    s = 0.14 + (0.76 * Math.floor(rnd() * 20)) / 20
    z = -0.84 + rnd() * (1.2 + 0.48 * Math.abs(Math.sin(s * 91 + sheet * 5)))
  }
  const g = a + (f - 0.5) * 0.9 * s * s
  const x = Math.cos(g) * s * 0.86
  const y = Math.sin(g) * s * 0.66
  const d = z * 0.36
  const tilt = 0.62
  return [x, -0.34 + y * Math.cos(tilt) - d * Math.sin(tilt), d * Math.cos(tilt) + y * Math.sin(tilt) - 0.2, part < 0.36 ? 1 : 0.1 + 0.4 * rnd()]
}

/** A lotus opening around the portrait. */
const lotus: Form = () => {
  const u0 = rnd()
  const ring = u0 < 0.27 ? 0 : u0 < 0.6 ? 1 : 2
  const n = [8, 10, 14][ring]
  const inner = [0.2, 0.22, 0.24][ring]
  const len = [0.3, 0.47, 0.72][ring]
  const wide = [0.105, 0.118, 0.128][ring]
  const petal = Math.floor(rnd() * n)
  const u = rnd() ** 0.8
  const kind = rnd()
  const v = kind < 0.3 ? (rnd() < 0.5 ? -1 : 1) : kind < 0.88 ? Math.round((rnd() * 2 - 1) * 6) / 6 : rnd() * 2 - 1
  const body = Math.sin(Math.PI * Math.min(1, u ** 0.82)) ** 0.72 * (1 - 0.12 * u)
  const across = v * wide * body
  const r = inner + len * u
  const phi = ((petal + (ring % 2) * 0.5) / n) * TAU
  const z = [0.34, 0.16, -0.06][ring] * Math.sin(u * 1.5) + 0.55 * across * across * 9 - 0.05
  return [r * Math.sin(phi) + across * Math.cos(phi), r * Math.cos(phi) - across * Math.sin(phi), z, 0.1 + 0.9 * u]
}

/** Two rings, each passing through the other. */
const rings: Form = (i) => {
  const second = i % 2
  const a = rnd() * TAU
  const strand = Math.floor(rnd() * 9)
  const b = (strand / 9) * TAU + a * 5
  const tube = 0.036 + 0.002 * gauss()
  const R = 0.5 + tube * Math.cos(b)
  const x = R * Math.cos(a)
  const y = R * Math.sin(a)
  const z = tube * Math.sin(b)
  const lean = second ? 0.92 : -0.92
  if (rnd() < 0.07) return [1.2 * gauss() * 0.6, 0.45 * gauss(), 0.5 * gauss(), second]
  return [x * Math.cos(lean) + z * Math.sin(lean) + (second ? 0.24 : -0.24), y, -x * Math.sin(lean) + z * Math.cos(lean), second]
}

const forms = [lump, sunrise, temple, tree, script, ripple, book, lotus, rings]

/** `mode` is an identity's index, or -1 at rest. */
export function build(mode: number, n: number) {
  seed = 7 + mode * 101
  const out = new Float32Array(n * 4)
  const form = forms[mode + 1]
  for (let i = 0; i < n; i++) out.set(form(i, n), i * 4)
  return out
}
