/** The nine forms again, this time as drawings: every one is the same number of strands. */

type P = [number, number, number]
/** A drawn curve, and a tone from 0 to 1 that says how bright its gold is. */
interface Curve {
  points: P[]
  tone: number
}

const TAU = Math.PI * 2
let seed = 7
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
/** Follows `f` from 0 to 1. */
const trace = (tone: number, n: number, f: (u: number) => P): Curve => ({ tone, points: range(n + 1).map((i) => f(i / n)) })

/** One long thread wound into a ball. */
const ball = () =>
  range(96).map((k) => {
    // The winding direction wanders, the way a hand turns a ball of wool.
    const lat = Math.acos(1 - 2 * ((k * 0.381966) % 1))
    const lon = k * 0.21 + Math.floor(k / 25) * 1.1
    const n: P = [Math.sin(lat) * Math.cos(lon), Math.cos(lat), Math.sin(lat) * Math.sin(lon)]
    const m = Math.hypot(n[0], n[1]) || 1
    const a: P = [-n[1] / m, n[0] / m, 0]
    const b: P = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]
    const r = 0.292 + 0.026 * rnd() + (k % 25 === 0 ? 0.13 * rnd() + 0.05 : 0)
    return trace(0.12 + 0.6 * rnd() ** 2, 120, (u) => {
      const w = u * TAU
      const q = r * (1 + 0.018 * Math.sin(w * 3 + k))
      return [q * (a[0] * Math.cos(w) + b[0] * Math.sin(w)), q * (a[1] * Math.cos(w) + b[1] * Math.sin(w)), q * (a[2] * Math.cos(w) + b[2] * Math.sin(w))]
    })
  })

const land = (x: number, z: number) => 0.075 * Math.sin(x * 2.3 + z * 3.1) * Math.sin(z * 2.2 + 0.6) + 0.04 * Math.sin(x * 5.1 - z * 4.3) + 0.016 * Math.sin(x * 11 + z * 9)
const sunrise = () => [
  ...range(52).map((k) => {
    const z = 0.95 - 3.1 * (k / 51) ** 1.25
    const w = 1.2 - z * 0.5
    return trace(0.22 + 0.3 * (k / 51), 220, (u) => [(u * 2 - 1) * w, -0.3 + land((u * 2 - 1) * w, z), z])
  }),
  ...range(9).map((k) => trace(1, 200, (u) => [(0.232 + k * 0.0052) * Math.cos(u * TAU), (0.232 + k * 0.0052) * Math.sin(u * TAU), 0])),
  ...range(144).map((k) => {
    const a = ((k + 0.5) / 144) * Math.PI * 1.2 - Math.PI * 0.1
    const reach = k % 2 ? 0.16 : k % 4 ? 0.42 : k % 8 ? 0.7 : 1.05
    return trace(0.9 - 0.4 * reach, 24, (u) => [(0.298 + reach * u) * Math.cos(a), (0.298 + reach * u) * Math.sin(a), -0.15 * u])
  }),
]

/** The plan of a temple tower: a square whose middle steps out twice. */
const plan: [number, number][] = [
  [-1, 0.86], [-0.7, 0.86], [-0.7, 0.95], [-0.38, 0.95], [-0.38, 1.05], [0.38, 1.05], [0.38, 0.95], [0.7, 0.95], [0.7, 0.86], [0.86, 0.86],
]
const temple = () => {
  const square = (half: number, y: number, tone: number): Curve => {
    const points: P[] = []
    for (let side = 0; side < 4; side++) {
      for (const [s, d] of plan) {
        let [x, z] = [Math.max(s, -0.86) * half, d * half]
        for (let i = 0; i < side; i++) [x, z] = [z, -x]
        points.push([x * 0.84, y, z * 0.84])
      }
    }
    points.push(points[0])
    return { points, tone }
  }
  const half = (v: number) => 0.47 * (1 - 0.80 * v ** 1.45) * (1 - 0.35 * v ** 7)
  const floor = -0.38
  const top = 0.33
  const curves: Curve[] = []
  range(26).forEach((i) => {
    const v = i / 25
    const y = floor + (top - floor) * v
    curves.push(square(half(v) * 1.02, y, 0.75), square(half(v) * 0.965, y + 0.010, 0.35))
  })
  range(5).forEach((i) => curves.push(square(0.66 - i * 0.022, floor - 0.075 + i * 0.015, 0.6)))
  // Ribs that climb to the crown.
  for (let side = 0; side < 4; side++)
    for (const [s, d] of [...plan, [0, 1.05], [-0.19, 1.05], [0.19, 1.05]] as [number, number][])
      curves.push(
        trace(0.62, 40, (u) => {
          let [x, z] = [Math.max(s, -0.86) * half(u), d * half(u)]
          for (let i = 0; i < side; i++) [x, z] = [z, -x]
          return [x * 0.84, floor + (top - floor) * u, z * 0.84]
        }),
      )
  // The ribbed crown stone, the pot above it, and the flag.
  range(22).forEach((k) => {
    const a = (k / 22) * TAU
    curves.push(trace(1, 24, (u) => [(0.045 + 0.05 * Math.sin(u * Math.PI)) * Math.cos(a), top + 0.012 + 0.045 * u, (0.045 + 0.05 * Math.sin(u * Math.PI)) * Math.sin(a)]))
  })
  range(12).forEach((k) => {
    const a = (k / 12) * TAU
    curves.push(trace(1, 24, (u) => [0.026 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * Math.cos(a), top + 0.057 + 0.095 * u, 0.026 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * Math.sin(a)]))
  })
  // A doorway of nested arches around the portrait.
  range(6).forEach((k) => {
    const r = 0.214 + k * 0.0095
    curves.push(trace(1, 90, (u) => {
      const leg = 0.28
      if (u < leg) return [-r, floor + (0 - floor) * (u / leg), 0]
      if (u > 1 - leg) return [r, floor + (0 - floor) * ((1 - u) / leg), 0]
      const w = ((u - leg) / (1 - 2 * leg)) * Math.PI
      return [-r * Math.cos(w), r * Math.sin(w) * 1.02 + 0.03 * Math.sin(w) ** 8, 0]
    }))
  })
  return curves
}

/** Every line runs from the root to one leaf, so the trunk is all of them together. */
const tree = () => {
  const curves: Curve[] = []
  const walk = (path: P[], dir: P, len: number, depth: number, root: boolean) => {
    if (!depth) {
      const slip = curves.length * 2.4
      const wide = root ? 0.03 : 0.036
      const n = path.length - 1
      curves.push({
        tone: root ? 0.35 : 0.5,
        points: range(n * 14 + 1).map((i) => {
          const at = i / 14
          const k = Math.min(n - 1, Math.floor(at))
          const f = at - k
          const [p0, p1, p2, p3] = [path[Math.max(0, k - 1)], path[k], path[k + 1], path[Math.min(n, k + 2)]]
          const r = wide * (1 - i / (n * 14)) ** 1.25
          const q = [0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * f + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * f * f + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * f ** 3))
          return [q[0] + r * Math.cos(slip + at * 0.7), q[1], q[2] + r * Math.sin(slip + at * 0.7)] as P
        }),
      })
      if (!root) {
        const tip = path[n]
        for (let j = 0; j < 2; j++) {
          const a = rnd() * TAU
          const long = 0.030 + 0.022 * rnd()
          curves.push(trace(1, 18, (u) => {
            const w = u * TAU
            const along = (long * (1 - Math.cos(w))) / 2
            const across = long * 0.24 * Math.sin(w)
            return [tip[0] + along * Math.cos(a) - across * Math.sin(a), tip[1] + along * Math.sin(a) + across * Math.cos(a), tip[2] + along * 0.3]
          }))
        }
      }
      return
    }
    const n = root ? (depth > 3 ? 4 : 2) : depth > 4 ? 5 : depth > 3 ? 3 : 2
    const spin = rnd() * TAU
    range(n).forEach((i) => {
      const phi = spin + (i / n) * TAU + rnd() * 0.6
      const open = (root ? 0.75 : depth > 4 ? 0.95 : 0.62) + rnd() * 0.25
      const d: P = [dir[0] + Math.cos(phi) * open, dir[1] * (root ? 0.55 : 0.85) + (root ? 0 : 0.10), dir[2] + Math.sin(phi) * open]
      const m = Math.hypot(...d)
      const u = d.map((v) => v / m) as P
      const l = len * (0.78 + rnd() * 0.25)
      const from = path[path.length - 1]
      walk([...path, from.map((v, c) => v + u[c] * l) as P], u, l, depth - 1, root)
    })
  }
  walk([[0, -0.5, 0], [0.012, -0.4, 0], [0, -0.28, 0]], [0, 1, 0], 0.265, 5, false)
  walk([[0, -0.36, 0], [0, -0.45, 0]], [0, -1, 0], 0.12, 4, true)
  return curves
}

/** Handwriting: each word is one stroke of the pen. */
const script = () => {
  const curves: Curve[] = []
  range(13).forEach((line) => {
    let x = -1.24 + 0.05 * rnd()
    while (x < 1.2) {
      const letters = 3 + Math.floor(rnd() * 6)
      const heights = range(letters).map(() => {
        const v = rnd()
        return v < 0.17 ? 2.7 : v < 0.27 ? -2.1 : v < 0.5 ? 0.6 : 1
      })
      const from = x
      const step = 0.0225
      curves.push(
        trace(0.35 + 0.65 * rnd(), letters * 20, (u) => {
          const w = u * letters
          const k = Math.min(letters - 1, Math.floor(w))
          const f = w - k
          const y = 0.0135 * (1 - Math.cos(f * TAU)) * heights[k]
          const px = from + w * step - 0.0108 * Math.sin(f * TAU) + y * 0.4
          return [px, 0.52 - line * 0.086 + y + 0.028 * Math.sin(px * 2.2 + 0.6), 0.36 * px * px - 0.2 + 0.05 * Math.sin(px * 3 + line * 0.25)]
        }),
      )
      x += letters * step + 0.030 + 0.02 * rnd()
    }
  })
  return curves
}

/** A voice spreading over still water. */
const ripple = () =>
  range(58).map((k) => {
    const r = 0.115 + k * 0.0245
    const crest = Math.cos(r * 23)
    return trace(0.5 + 0.5 * crest, 260, (u) => {
      const a = u * TAU + k * 0.4
      const h = 0.105 * Math.cos(r * 23 + 0.35 * Math.sin(a * 3)) * Math.exp(-r * 1.1)
      const [x, z] = [r * Math.cos(a), r * Math.sin(a)]
      return [x, h * 0.56 - z * 0.6, z * 0.56 + h * 0.83]
    })
  })

/** An open book, its pages caught mid-turn. */
const book = () => {
  const curves: Curve[] = []
  const tilt = 0.62
  range(13).forEach((sheet) => {
    const f = sheet / 12
    const a = Math.PI * (0.05 + 0.9 * f)
    const at = (s: number, z: number): P => {
      const g = a + (f - 0.5) * 0.95 * s * s
      const [x, y, d] = [Math.cos(g) * s * 0.88, Math.sin(g) * s * 0.68, z * 0.37]
      return [x, -0.35 + y * Math.cos(tilt) - d * Math.sin(tilt), d * Math.cos(tilt) + y * Math.sin(tilt) - 0.2]
    }
    curves.push(trace(1, 90, (u) => (u < 0.38 ? at(u / 0.38, -1) : u < 0.62 ? at(1, ((u - 0.38) / 0.24) * 2 - 1) : at(1 - (u - 0.62) / 0.38, 1))))
    curves.push(trace(0.7, 30, (u) => at(0.985, u * 2 - 1)))
    if (sheet === 0 || sheet === 12) range(4).forEach((k) => curves.push(trace(0.5, 60, (u) => { const p = at(u, 1); return [p[0], p[1] - 0.012 * (k + 1), p[2]] })))
    range(21).forEach((row) => {
      const s = 0.14 + row * 0.038
      const end = -0.82 + (row % 7 === 6 ? 0.7 : 1.5) + 0.13 * rnd()
      curves.push(trace(0.22 + 0.2 * rnd(), 24, (u) => at(s, -0.82 + (end + 0.82) * u)))
    })
  })
  return curves
}

/** A lotus opening around the portrait. */
const lotus = () => {
  const curves: Curve[] = []
  ;[
    { n: 8, inner: 0.2, len: 0.29, wide: 0.105, lift: 0.34 },
    { n: 10, inner: 0.21, len: 0.46, wide: 0.122, lift: 0.16 },
    { n: 14, inner: 0.22, len: 0.72, wide: 0.134, lift: -0.06 },
  ].forEach((ring, r) =>
    range(ring.n).forEach((petal) => {
      const phi = ((petal + (r % 2) * 0.5) / ring.n) * TAU
      const at = (u: number, v: number): P => {
        const body = Math.sin(Math.PI * Math.min(1, u ** 0.82)) ** 0.72 * (1 - 0.12 * u)
        const across = v * ring.wide * body
        const out = ring.inner + ring.len * u
        return [out * Math.sin(phi) + across * Math.cos(phi), out * Math.cos(phi) - across * Math.sin(phi), ring.lift * Math.sin(u * 1.5) + 5 * across * across - 0.05]
      }
      // The outline is one line, up one side and down the other. Veins follow its shape.
      curves.push(trace(1, 100, (u) => (u < 0.5 ? at(u * 2, -1) : at(2 - u * 2, 1))))
      ;[-0.86, -0.7, -0.54, -0.38, -0.22, -0.07, 0.07, 0.22, 0.38, 0.54, 0.7, 0.86].forEach((v) => curves.push(trace(0.32, 40, (u) => at(u * (1 - 0.10 * (1 - Math.abs(v))), v))))
    }),
  )
  return curves
}

/** Two rings, each passing through the other, plaited from fine wire. */
const rings = () =>
  range(2).flatMap((second) =>
    range(30).map((k) => {
      const lean = second ? 0.92 : -0.92
      const way = k % 2 ? 7 : -7
      return trace(second ? 0.95 : 0.55, 420, (u) => {
        const a = u * TAU
        const b = (k / 30) * TAU + a * way
        const tube = 0.040
        const R = 0.5 + tube * Math.cos(b)
        const [x, y, z] = [R * Math.cos(a), R * Math.sin(a), tube * Math.sin(b)]
        return [x * Math.cos(lean) + z * Math.sin(lean) + (second ? 0.24 : -0.24), y, -x * Math.sin(lean) + z * Math.cos(lean)]
      })
    }),
  )

const drawings = [ball, sunrise, temple, tree, script, ripple, book, lotus, rings]

/**
 * Cuts a drawing into `strands` pieces of `m` points each. Long curves are shared between
 * several strands end to end, so nothing shows a join. Each point is x, y, z and tone.
 */
export function draw(mode: number, strands: number, m: number) {
  seed = 11 + mode * 101
  let curves = drawings[mode + 1]()
  const lengths = new Map(
    curves.map((c) => {
      const sums = [0]
      c.points.forEach((p, i) => i && sums.push(sums[i - 1] + Math.hypot(...p.map((v, k) => v - c.points[i - 1][k]))))
      return [c, sums]
    }),
  )
  const long = (c: Curve) => lengths.get(c)!.at(-1)!
  if (curves.length > strands) curves = [...curves].sort((a, b) => long(b) - long(a)).slice(0, strands)
  // Hand each spare strand to whichever curve is stretched the furthest.
  const share = curves.map(() => 1)
  for (let left = strands - curves.length; left > 0; left--) {
    let best = 0
    for (let i = 1; i < curves.length; i++) if (long(curves[i]) / share[i] > long(curves[best]) / share[best]) best = i
    share[best]++
  }
  const out = new Float32Array(strands * m * 4)
  let o = 0
  curves.forEach((c, i) => {
    const sums = lengths.get(c)!
    let k = 0
    for (let part = 0; part < share[i]; part++) {
      for (let j = 0; j < m; j++) {
        const d = (long(c) * (part + j / (m - 1))) / share[i]
        while (k < sums.length - 2 && sums[k + 1] < d) k++
        while (k > 0 && sums[k] > d) k--
        const f = Math.min(1, (d - sums[k]) / (sums[k + 1] - sums[k] || 1))
        const [p, q] = [c.points[k], c.points[k + 1]]
        out.set([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, c.tone], o)
        o += 4
      }
    }
  })
  return out
}
