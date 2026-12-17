import { brush, spark, type Surface } from './drawing'
import { stages, type Rarity } from './collection'
import { hero } from './harvestArt'

export const hatchDuration = 4900
export const nestX = 146,
  nestY = 76
export const eggs = {
  Common: ['#47383d', '#deb187', '#fff1c8', '#ffffe9', '#34735b', '#86c754'],
  Uncommon: ['#254654', '#4a9894', '#91e4bf', '#deffca', '#147579', '#fff483'],
  Rare: ['#292f62', '#4d72bf', '#77c9f0', '#c1effd', '#3650b1', '#fff9de'],
  Epic: ['#40245d', '#844798', '#d580ca', '#ffc2e1', '#682783', '#ffe388'],
  Legendary: ['#49263f', '#b85443', '#f19b38', '#ffdf73', '#a83c36', '#fffbd0'],
} as const
const wave = (t: number) => Math.round(Math.sin(t))
const widths = [2, 4, 5, 6, 6, 7, 7, 8, 8, 9, 9, 9, 9, 9, 9, 9, 8, 8, 7, 6, 4, 2]
// Local coordinates use the centre of the base as the anchor. The top
// shears by at most two pixels while the lowest pixels stay planted.
export function egg(
  g: Surface,
  x: number,
  y: number,
  kind: Rarity,
  percent: number,
  t: number,
  wobble?: number,
) {
  const [edge, shade, color, light, mark, glint] = eggs[kind]
  const stage = stages.filter((n) => percent >= n).length - 1
  const tilt = wobble ?? (stage >= 4 ? wave(t / 120) : stage === 3 && t % 3900 < 520 ? wave(t / 82) : 0)
  const { box, oval, line } = brush(g, x, y)
  const sway = (b: number) => Math.round((tilt * -b) / 22)
  const spot = (a: number, b: number, w: number, h: number, c: string) => box(a + sway(b), b, w, h, c)
  if (stage >= 4) {
    for (let j = 0; j < widths.length; j++) {
      const r = widths[j] + 1 + Number(t % 1400 < 700)
      spot(-r, j - 22, r * 2 + 1, 1, t % 1400 < 700 ? '#fff5b4' : '#ffdc84')
    }
  }
  widths.forEach((r, j) => {
    const b = j - 22
    spot(-r, b, r * 2 + 1, 1, edge)
    if (!j || j === 21) return
    spot(1 - r, b, r * 2 - 1, 1, shade)
    if (j < 19) spot(1 - r, b, r * 2 - 2 - Math.floor(j / 7), 1, color)
    if (j < 14 && j > 1) spot(2 - r, b, Math.max(1, r - 2), 1, light)
  })
  function gem(a: number, b: number, r: number, c: string) {
    for (let i = -r; i <= r; i++) {
      const n = r - Math.abs(i)
      spot(a - n, b + i, n * 2 + 1, 1, c)
    }
  }
  if (kind === 'Common') {
    for (const [a, b, r] of [
      [-5, -8, 2],
      [4, -15, 2],
      [4, -5, 2],
      [-1, -16, 1],
    ]) {
      oval(a + sway(b), b, r, r, mark)
      spot(a - r + 1, b - r, 2 * r - 1, r + 1, glint)
    }
    spot(-1, -10, 2, 2, mark)
  } else if (kind === 'Uncommon') {
    for (let i = -7; i <= 7; i++) {
      const v = -6 - Math.abs((i % 6) - 3)
      spot(i, Math.max(-12, v), 1, 3, mark)
      spot(i, Math.max(-12, v) + 1, 1, 1, glint)
    }
    gem(2, -16, 2, mark)
    gem(2, -16, 1, glint)
  } else if (kind === 'Rare') {
    for (const [a, b, r] of [
      [0, -11, 5],
      [-6, -6, 1],
      [6, -6, 1],
      [2, -18, 1],
    ]) {
      gem(a, b, r, mark)
      gem(a, b, r - 1, glint)
    }
    gem(0, -11, 2, shade)
    spot(-1, -12, 2, 2, light)
  } else if (kind === 'Epic') {
    for (let i = -7; i <= 7; i++) spot(i, -8 + Math.round(i / 3), 1, 3, mark)
    oval(sway(-12), -12, 5, 5, mark)
    oval(sway(-12), -12, 4, 4, glint)
    oval(2 + sway(-13), -13, 3, 3, mark)
    gem(3, -12, 1, light)
    gem(-3, -5, 1, glint)
  } else {
    for (let a = -8; a <= 8; a++) {
      const b = -7 - Math.floor(Math.abs(a) / 2)
      spot(a, b, 1, 4, mark)
      spot(a, b + 1, 1, 1, glint)
    }
    gem(0, -11, 5, mark)
    gem(0, -11, 4, glint)
    gem(0, -11, 2, shade)
    for (let i = -1; i <= 1; i++) gem(i * 4, -18 + Math.abs(i) * 2, 1, mark)
  }
  spot(-4, -17, 2, 2, '#ffffff')
  spot(-5, -15, 1, 2, '#ffffff')
  // Hairline fracture, forks and an opening seam.
  const cracks = [
    [
      [0, -21],
      [1, -18],
      [-1, -16],
      [1, -14],
    ],
    [
      [1, -14],
      [-2, -10],
      [2, -8],
      [0, -5],
    ],
    [
      [-8, -10],
      [-5, -12],
      [-2, -10],
      [1, -12],
      [4, -9],
      [8, -11],
    ],
    [
      [1, -14],
      [4, -15],
      [6, -17],
    ],
    [
      [0, -5],
      [-2, -3],
      [-1, -1],
    ],
  ]
  for (const path of cracks.slice(0, stage)) {
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1],
        [u, v] = path[j]
      line(a + sway(b) + 1, b, u + sway(v) + 1, v, 0, '#fffae7')
      line(a + sway(b), b, u + sway(v), v, 0, edge)
    }
  }
  const index = Object.keys(eggs).indexOf(kind)
  for (let i = 0; i < index + 1; i++) {
    const tick = (t + 721 * i) % 2400
    if (tick > 900 && stage < 4) continue
    const a = (i % 2 ? 1 : -1) * (11 + wave(tick / 300 + i)),
      b = -5 - Math.floor(tick / 100)
    if (kind === 'Common') {
      box(a, b, 2, 1, '#e1f68d')
      box(a + 1, b - 1, 2, 1, '#719c42')
    }
    if (kind === 'Uncommon') oval(a, b, 1, 1, glint)
    if (kind === 'Rare') spark(g, x + a, y + b, 1 + Number(tick < 420))
    if (kind === 'Epic') {
      box(a, b, 2, 2, light)
      box(a - 1, b + 3, 1, 1, glint)
    }
    if (kind === 'Legendary') spark(g, x + a, y + b, (i % 2) + 1)
  }
}
export function nest(g: Surface, front = false, x = nestX, y = nestY) {
  const { box, oval, line } = brush(g, x, y)
  if (!front) {
    oval(0, 3, 17, 4, '#649a52')
    oval(0, 1, 15, 4, '#926040')
    oval(0, 0, 13, 3, '#633847')
    for (const d of [-1, 1]) {
      oval(d * 13, -1, 4, 2, '#346446')
      line(d * 14, -2, d * 18, -5, 1, '#5b9438')
      box(d * 15, -4, 2, 1, '#bdde5b')
    }
    return
  }
  for (let i = -13; i < 14; i++) {
    const h = Math.round(3 - (i * i) / 36)
    box(i, h - 1, 1, 4, '#76422d')
    box(i, h - 1, 1, 3, i % 4 === 0 ? '#d2783a' : '#f1af49')
    box(i, h - 1, 1, 1, '#ffe693')
  }
  for (let i = -12; i <= 12; i += 4)
    line(i, 2 - Math.round((i * i) / 36), i + 2, -Math.round((i * i) / 36), 0, '#ffdc70')
}

export function zoom(g: Surface, x: number, y: number, scale: number): Surface {
  return {
    get fillStyle() {
      return g.fillStyle
    },
    set fillStyle(c) {
      g.fillStyle = c
    },
    fillRect(a, b, w, h) {
      const u = Math.round(a * scale),
        v = Math.round(b * scale)
      g.fillRect(x + u, y + v, Math.round((a + w) * scale) - u, Math.round((b + h) * scale) - v)
    },
  }
}
function wash(g: Surface, color: string, opacity: number) {
  const ctx = g as Surface & { globalAlpha: number }
  ctx.globalAlpha = opacity
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 198, 180)
  ctx.globalAlpha = 1
}
const clamp = (v: number) => Math.max(0, Math.min(1, v))
export function hatch(g: Surface, kind: Rarity, id: string, t: number) {
  const { oval, box } = brush(g)
  const u = clamp(t / 870),
    shimmer = clamp((t - 920) / 1450)
  nest(g)
  wash(g, '#28335d', 0.56 * u)
  const x = Math.round(nestX + (99 - nestX) * u),
    y = Math.round(nestY + (112 - nestY) * u - 28 * Math.sin(u * Math.PI))
  if (t > 510) {
    const fade = clamp((t - 510) / 530)
    const { line } = brush(g)
    const ctx = g as Surface & { globalAlpha: number }
    ctx.globalAlpha = fade * 0.076
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6 + Math.min(t, 4900) / 4500
      for (let q = 12; q < 70; q += 4) {
        line(
          99 + Math.round(q * Math.cos(a)),
          85 + Math.round(q * Math.sin(a)),
          99 + Math.round((q + 4) * Math.cos(a)),
          85 + Math.round((q + 4) * Math.sin(a)),
          Math.floor(q / 15),
          '#ffe5ac',
        )
      }
    }
    ctx.globalAlpha = fade * 0.25
    oval(99, 115, 42, 10, '#bffe8d')
    ctx.globalAlpha = 1
    if (fade > 0.08) oval(99, 115, Math.round(fade * 23), Math.round(4 * fade), '#45526b')
  }
  if (t < 2650) {
    const tilt = t < 740 ? 0 : Math.round((1 + shimmer * 2) * Math.sin(t / (85 - shimmer * 13)))
    egg(zoom(g, x, y, 1 + u), 0, 0, kind, Math.min(100, 50 + Math.floor(shimmer * 3) * 25), t, tilt)
    if (t < 440) nest(g, true)
  } else {
    const pop = clamp((t - 2650) / 770)
    const top = 114 - Math.round(18 * Math.sin(Math.PI * pop))
    const scale = 1 + clamp(pop * 2) * 0.49
    hero(
      zoom(g, 99 - Math.round(24 * scale), top - Math.round(47 * scale), scale),
      0,
      0,
      t < 4230 ? 'Celebrating' : 'Idle',
      t - 2650,
      false,
      id,
    )
    const pal = eggs[kind]
    for (let i = 0; i < 14; i++) {
      const fall = clamp((t - 2650) / (740 + i * 41))
      if (fall === 1) continue
      const a = 99 + (i % 2 ? 1 : -1) * Math.round(9 + (35 + (i % 5) * 11) * fall)
      const b = Math.round(90 + fall * 37 - (34 + (i % 3) * 16) * Math.sin(fall * Math.PI))
      box(a - 3, b, 6, 3, pal[1])
      box(a - 2, b - 2, 4, 4, pal[2])
      box(a - 1, b - 2, 2, 2, pal[3])
      box(a + 1, b + 1, 3, 1, pal[4])
    }
    if (t > 3400 && t < 6150) {
      const b = 37 - Math.floor((t - 3400) / 130)
      for (const [j, w] of [2, 3, 3, 2, 1, 0].entries()) box(99 - w, b + j, w * 2 + 1, 1, '#ff7580')
      box(99, b, 1, 1, '#ffdbb2')
      box(97, b + 1, 2, 1, '#fff5da')
    }
  }
  for (let i = 0; i < 24; i++) {
    const age = t - 1020 - i * 51
    if (age <= 0 || age > 2250) continue
    const angle = i * 2.4 + age / 2100,
      radius = 25 + age / 36
    spark(
      g,
      99 + Math.round(Math.cos(angle) * radius),
      85 + Math.round(Math.sin(angle) * radius * 0.84),
      1 + (i % 3),
    )
  }
  const flash = clamp(1 - Math.abs(t - 2650) / 340)
  if (flash) wash(g, '#fffbd9', 0.94 * flash)
}
