import { brush, type Surface } from './drawing'
import { clippedSky, opacity, seed } from './landscape'
import { mix, type Palette } from './palettes'
import { decor, glow } from './decorations'
import type { Environment } from './environment'
import type { Pose } from './clips'

const round = Math.round
const wave = (t: number) => Math.sin(t)
const positions = Array.from({ length: 96 }, (_, i) => [
  seed(i + 4),
  seed(2 * i + 981),
  seed(i * 13 + 86),
  seed(71 * i + 917),
])
function stars(g: Surface, e: Environment, p: Palette, t: number, wide: boolean) {
  const sky = clippedSky(g, wide),
    { box, oval } = brush(sky)
  const visibility = (1 - e.cloud * 0.92) * (1 - e.fog * 0.94)
  const h = wide ? 43 : 27
  const x = wide ? 112 : 76,
    y = wide ? 16 : 10
  const night = Math.max(0, (e.dark - 0.31) / 0.69)
  const sunPower = Math.max(e.gold, e.dawn)
  opacity(g, visibility * sunPower, () => {
    const sx = e.dawn > e.gold ? 91 : 117,
      sy = h - 12
    glow(sky, sx, sy, 19, '#ffec92', 0.9)
    oval(sx, sy, 8, 8, '#ffcf70')
    oval(sx, sy - 1, 7, 7, '#fff5b4')
    box(sx - 13, sy + 3, 17, 1, '#ffda88')
    box(sx + 1, sy + 5, 18, 1, '#ffca85')
  })
  opacity(g, night * visibility, () => {
    for (let i = 0; i < 56; i++) {
      const [a, b, c] = positions[i],
        u = round(a * 197),
        v = round(b * h)
      const bright = wave(t / (660 + c * 1120) + i)
      if (i % 11 === 0 && bright > 0.48 && e.density > 0) {
        box(u - 1, v, 3, 1, '#85a5f4')
        box(u, v - 1, 1, 3, '#85a5f4')
      }
      box(u, v, 1, 1, bright > 0 ? '#fffbd9' : '#acc4f1')
    }
    const age = t % 43700
    if (age < 1050 && e.density && wide) {
      const u = round(84 + age * 0.048),
        v = round(4 + age * 0.021)
      for (let i = 0; i < 9; i++) box(u - i * 2, v - i, 2, 1, i < 2 ? '#ffface' : '#879dde')
    }
  })
  opacity(g, visibility * Math.max(0, (e.dark - 0.53) / 0.47), () => {
    glow(sky, x, y, wide ? 20 : 13, '#6da4ff', 0.63)
    const r = wide ? 9 : 6
    for (let j = -r; j <= r; j++) {
      const w = round(Math.sqrt(r * r - j * j))
      for (let i = -w; i <= w; i++) {
        if ((i - 4) ** 2 + (j + 3) ** 2 < (r - 0.3) ** 2) continue
        box(x + i, y + j, 1, 1, i === -w || j === r ? '#bbdcff' : '#fffbd5')
      }
    }
  })
}
function clouds(g: Surface, e: Environment, p: Palette, t: number, wide: boolean) {
  const sky = clippedSky(g, wide),
    { box, oval } = brush(sky)
  const colors = p.cloud.map((c) => '#' + c)
  for (let i = 0; i < 11; i++) {
    const [a, b, c] = positions[i + 23]
    const x = Math.floor((a * 271 + t / (493 + 510 * c)) % 271) - 38
    const y = round((wide ? 9 : 5) + b * (wide ? 31 : 16))
    const w = round(13 + a * 12 + e.cloud * 7)
    const density = i < 3 ? 0.98 - e.dark * 0.8 : Math.min(1, Math.max(0, e.cloud * 2 - i * 0.095))
    opacity(g, density, () => {
      box(x - w, y, w * 2, 2, colors[0])
      box(x - w + 3, y - 2, w * 2 - 5, 3, colors[1])
      oval(x - 2, y - 3, round(w * 0.48), 4, colors[1])
      oval(x - 4, y - 5, round(w * 0.27), 3, colors[2])
      oval(x + 5, y - 3, 6, 2, colors[2])
      box(x - w + 4, y - 2, w + 13, 2, colors[2])
      box(x - w - 6, y + 1, 4, 1, colors[2])
      box(x + w + 1, y - 1, 6, 1, colors[1])
    })
  }
}

function mist(g: Surface, e: Environment, p: Palette, t: number, wide: boolean) {
  const { box, oval } = brush(g)
  const intensity = Math.max(e.dawn * 0.32, e.fog)
  if (!intensity) return
  const c = '#' + mix(p.snow[2], p.sky[5], 0.42)
  for (let i = 0; i < 12; i++) {
    const [a, b, d] = positions[i + 14]
    const x = round((a * 323 + t / (592 + 621 * b)) % 323) - 60
    const y = round((wide ? 43 : 23) + d * (wide ? 47 : 28))
    opacity(g, intensity * (0.23 + b * 0.22), () => {
      oval(x, y, 45, 3, c)
      oval(x - 12, y - 3, 21, 4, c)
      oval(x + 11, y - 3, 13, 2, c)
      box(x - 49, y + 4, 62, 1, c)
      box(x + 18, y + 3, 39, 1, c)
    })
  }
}

function foliage(g: Surface, e: Environment, p: Palette, t: number, wide: boolean) {
  const { line, oval, box } = brush(g)
  const wind = wave(t / 2630) + wave(t / 946) * 0.43
  const offset = wide ? 16 : 0
  for (const d of [-1, 1]) {
    const u = d === 1 ? 10 : 187,
      v = offset + 11
    const bend = round(1.25 * wind)
    line(u, v, u + 18 * d, v + 5 + bend, 1, '#' + p.wood[1])
    for (let j = 0; j < 7; j++) {
      const x = u + (15 + j * 2) * d + bend,
        y = v + round(3 * wave(j * 0.94)) + bend
      oval(x, y, 4, 3, '#' + p.tree[0])
      oval(x, y - 2, 4, 3, '#' + p.tree[1])
      box(x - 2, y - 4, 5, 2, '#' + (e.chill > 0.5 ? p.snow[2] : p.tree[3]))
      box(x - 1, y - 5, 2, 1, '#' + (e.season === 'Spring' ? p.flower[2] : p.tree[4]))
    }
    opacity(g, 0.22, () => oval(u + 9 * d + bend, offset + 56, 19, 3, '#' + p.turf[0]))
  }
  for (let i = 0; i < (wide ? 54 : 16); i++) {
    const [a, b, c] = positions[i + 9]
    const x = round(197 * a),
      y = round((wide ? 68 : 49) + b * (wide ? 105 : 25))
    const lean = round(wave(t / (660 + c * 860) + x * 0.085) + wind * 0.48)
    if (e.chill > 0.74 && i % 3) continue
    line(x, y, x + lean, y - 3, 0, '#' + p.turf[0])
    line(x + 2, y, x + 3 + lean, y - 4, 0, '#' + p.turf[1])
    if (i % 4 === 0 && e.chill < 0.6) {
      const u = x + lean
      box(u - 2, y - 5, 5, 2, '#' + p.flower[i % 3])
      box(u - 1, y - 6, 3, 4, '#' + p.flower[i % 3])
      box(u, y - 5, 1, 1, '#' + p.flower[3])
    }
  }
}
function precipitation(g: Surface, e: Environment, p: Palette, t: number, wide: boolean) {
  const h = wide ? 180 : 76
  const { line, box, oval } = brush(g)
  const rain = e.rain,
    snow = e.snow
  const water = '#' + mix(p.sky[4], 'ecfaff', 0.8)
  if (rain > 0) {
    opacity(g, 0.48 * rain, () => {
      for (const [x, y, w] of wide
        ? [
            [47, 96, 11],
            [124, 92, 9],
            [79, 153, 16],
            [149, 148, 13],
            [25, 121, 7],
          ]
        : [
            [37, 60, 8],
            [154, 68, 6],
          ]) {
        oval(x, y, w, 2, '#' + p.turf[0])
        oval(x, y - 1, w - 1, 1, '#' + p.sky[3])
        box(x - 5, y - 1, 6, 1, water)
        if (wide && e.enabled.includes('lantern') && x === 149 && e.dark > 0.32) {
          box(x + 6, y - 1, 6, 1, '#ffb45c')
          box(x + 8, y, 3, 1, '#fff394')
        }
        const v = Math.floor(((t + 113 * x) % 2200) / 410)
        box(x - v, y, 2 * v, 1, water)
      }
      for (let i = 0; i < 35; i++) {
        const [a, b] = positions[i]
        box(round(197 * a), round((wide ? 72 : 50) + b * (wide ? 99 : 24)), 2 + (i % 4), 1, water)
      }
    })
    const n = rain * e.density * (wide ? 82 : 39)
    opacity(g, Math.min(0.72, 0.49 + rain * 0.25), () => {
      for (let i = 0; i < n; i++) {
        const [a, b, c, d] = positions[i]
        const ground = round(h * (0.5 + 0.49 * d))
        const age = (t / (750 + 560 * b) + a) % 1
        const x = round((c * 220 - 25 * age + 220) % 220) - 6,
          y = round(ground * age)
        if (age > 0.95) {
          box(x - 2, ground - 1, 2, 1, water)
          box(x + 2, ground - 1, 1, 1, water)
          box(x, ground, 1, 1, water)
        } else line(x, y, x + 1 + (i % 2), y - (i % 2 ? 5 : 3), 0, i % 3 ? water : '#' + p.snow[2])
      }
    })
  }
  if (snow > 0)
    for (let layer = 0; layer < 2; layer++) {
      opacity(g, layer ? 0.94 : 0.67, () => {
        for (let i = 0; i < e.density * snow * (wide ? 41 : 17); i++) {
          const [a, b, c, d] = positions[i + layer * 42]
          const y = Math.floor(((t / (7300 + 6500 * c - layer * 2700) + b) % 1) * (h + 5)) - 3
          const x = round(a * 198 + wave(y * 0.065 + d * 7) * 4 + wave(t / 2400) * 3)
          box(x, y, layer + 1, 1, '#' + p.snow[2])
          if (layer && i % 3 === 0) {
            box(x, y - 1, 1, 3, '#fffaf6')
            box(x - 1, y, 3, 1, '#fffaf6')
          }
        }
      })
    }
}

export function butterfly(t: number, wide: boolean) {
  return {
    x: round(116 + 43 * wave(t / 4770) + 16 * wave(t / 1337)),
    y: round((wide ? 77 : 26) + 10 * wave(t / 1631) + 5 * wave(t / 727)),
  }
}
function wildlife(g: Surface, e: Environment, p: Palette, t: number, wide: boolean) {
  if (!e.life || e.density <= 0) return
  const { box, line, oval } = brush(g)
  const fair = e.rain < 0.12 && e.snow < 0.1 && e.fog < 0.55
  const autumn = e.season === 'Autumn'
  const spring = e.season === 'Spring'
  const cherry = wide && e.enabled.includes('cherry')
  if (e.chill < 0.65 || cherry) {
    for (let i = 0; i < (wide ? 10 : 4) * e.density; i++) {
      const [a, b, c, d] = positions[60 + i]
      const phase = (t / (14000 + 13000 * b) + a) % 1
      const petal = cherry && (e.chill > 0.65 || i % 3 === 0)
      if (phase > 0.62 || (!autumn && !spring && !petal && (i > 1 || e.chill > 0.65))) continue
      const x = round((petal ? 18 : 170 * c) + phase * 47 + 7 * wave(phase * 22 + i))
      const y = round((wide ? 249 : 116) * phase + (wide ? 19 : 3))
      const color = autumn && !petal ? p.tree[i % 2 ? 3 : 4] : p.flower[i % 2 ? 2 : 0]
      box(x, y, 2 + Number(autumn), 1, '#' + color)
      box(x + round(wave(phase * 36 + d) * 2), y - 1, 2, 1, '#' + color)
    }
  }
  // One larger maple leaf sweeps towards the companion's nose. Their hop
  // follows its descent on the same clock, even after minimising.
  const drift = (t % 34000) - 4800
  if (autumn && fair && drift > 0 && drift < 5500) {
    const u = drift / 5500
    const x = round(137 + u * 25 + 9 * wave(u * 14)),
      y = round((wide ? 28 : 0) + u * (wide ? 103 : 64))
    box(x - 1, y, 4, 2, '#' + p.tree[1])
    box(x, y - 1, 2, 2, '#' + p.tree[3])
    box(x + round(2 * wave(u * 20)), y - 1, 1, 1, '#' + p.tree[4])
    box(x - 1, y + 2, 1, 1, '#' + p.wood[2])
  }
  if (fair && e.dark < 0.25 && e.chill < 0.5 && !autumn) {
    for (let i = 0; i < (wide ? 2 : 1) * e.density; i++) {
      const tick = t * (i ? 1.27 : 1) + 15572 * i
      const { x, y } = butterfly(tick, wide)
      const flutter = 1 + round((1 + wave(tick / 105)) * 0.8)
      for (const d of [-1, 1]) {
        oval(x + d * flutter, y - 1, flutter, 2, '#5d4352')
        oval(x + d * flutter, y - 2, flutter - 1, 1, i ? '#ff9b86' : '#ffe477')
        box(x + d, y + 1, 2, 1, '#fffce2')
      }
      box(x, y - 2, 1, 4, '#503747')
    }
  }
  if (e.dark > 0.28 && e.chill < 0.5 && e.rain < 0.65) {
    for (let i = 0; i < (wide ? 16 : 7) * e.density; i++) {
      const [a, b, c, d] = positions[i + 17]
      const x = round(a * 186 + 6 + wave(t / (1452 + c * 1763)) * 9),
        y = round((wide ? 58 : 21) + b * (wide ? 100 : 43) + wave(t / (967 + d * 1836)) * 6)
      const f = (0.5 + 0.5 * wave(t / (651 + 459 * c) + a * 47)) * e.dark
      if (f < 0.17) continue
      glow(g, x, y, 6, '#ebff69', f * 0.85)
      opacity(g, Math.min(1, f * 2.7), () => box(x, y, 2, 1, '#fffcb1'))
    }
  }
  if (e.dawn > 0.15 && fair)
    for (let i = 0; i < 19 * e.density; i++) {
      const [a, b, c] = positions[i + 12]
      const x = round(190 * a),
        y = round((wide ? 71 : 51) + b * (wide ? 96 : 18))
      const phase = (t + 8100 * b) % (4600 + 3200 * c)
      if (phase > 900) continue
      opacity(g, e.dawn * (1 - phase / 900), () => {
        line(x - 1, y, x + 1, y, 0, '#eeffff')
        line(x, y - 1, x, y + 1, 0, '#ffffff')
      })
    }
}

export function atmosphere(g: Surface, e: Environment, p: Palette, now: number, wide: boolean) {
  const t = e.reduced ? 13200 : now
  stars(g, e, p, t, wide)
  clouds(g, e, p, t, wide)
  foliage(g, e, p, t, wide)
  mist(g, e, p, t, wide)
  if (wide) decor(g, e, p, t)
  precipitation(g, e, p, t, wide)
  wildlife(g, e, p, t, wide)
}

// Only called at home while the foreground is free. The registry still
// supplies the poses and frame timings for all seven companions.
export function gardenGesture(
  e: Environment,
  now: number,
  wide: boolean,
): { pose: Pose; tick: number; sleep?: boolean } | undefined {
  if (e.reduced) return { pose: 'Idle', tick: 0 }
  if (!e.life) return
  const phase = now % 34000
  if (e.dark > 0.69) {
    if (phase < 1650) return { pose: 'Yawning', tick: phase }
    return { pose: 'Sitting', tick: 850, sleep: true }
  }
  if (e.dark > 0.3 && phase < 1600) return { pose: 'Yawning', tick: phase }
  if (e.rain > 0.01 && (e.rain < 0.18 || phase < 2200))
    return { pose: 'Perking up', tick: Math.min(194, phase) }
  const fair = e.rain < 0.12 && e.snow < 0.1 && e.fog < 0.55
  if (e.season === 'Autumn' && fair && phase > 8400 && phase < 9080 && e.density)
    return { pose: 'Hopping', tick: phase - 8400 }
  if (
    e.season !== 'Autumn' &&
    fair &&
    e.density &&
    e.dark < 0.25 &&
    e.chill < 0.5 &&
    butterfly(now, wide).x > 137
  )
    return { pose: 'Looking', tick: now }
  if (phase > 24400 && phase < 29100) return { pose: 'Sitting', tick: phase }
}
