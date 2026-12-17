import { meadow } from './meadow'
import { brush, type Surface } from './drawing'
import { mix, palette, swatches, type Palette } from './palettes'
import type { Environment } from './environment'

export const width = 198
export function seed(i: number) {
  const n = Math.sin((i + 230) * 17.435) * 55767.432
  return n - Math.floor(n)
}
// Compile the original meadow once at each resolution. The index of a pixel
// identifies its material, including the edges where snow can settle.
function terrain(wide: boolean) {
  const h = wide ? 180 : 76
  const data = new Uint8Array(width * h)
  const ids = new Map<string, number>()
  const colors: string[] = []
  let pen = 0
  meadow(
    {
      set fillStyle(v) {
        const hex = String(v).slice(1)
        if (!ids.has(hex)) {
          ids.set(hex, colors.length)
          colors.push(hex)
        }
        pen = ids.get(hex)!
      },
      get fillStyle() {
        return ''
      },
      fillRect(x, y, w, b) {
        for (let j = Math.max(0, y); j < Math.min(h, y + b); j++)
          if (x < width && x + w > 0)
            data.fill(pen, j * width + Math.max(0, x), j * width + Math.min(width, x + w))
      },
    },
    wide,
    true,
  )
  const kinds = colors.map((c) => swatches.get(c))
  const sky = data.map((i) => Number(kinds[i]?.[0] === 'sky'))
  return { data, kinds, sky, h, colors }
}
const terrainCache = new Map<boolean, ReturnType<typeof terrain>>()
export function base(wide: boolean) {
  if (!terrainCache.has(wide)) terrainCache.set(wide, terrain(wide))
  return terrainCache.get(wide)!
}
export function opacity(g: Surface, a: number, fn: () => void) {
  if (a <= 0) return
  const ctx = g as CanvasRenderingContext2D
  const prev = ctx.globalAlpha ?? 1
  ctx.globalAlpha = prev * Math.min(1, a)
  fn()
  ctx.globalAlpha = prev
}
export function clippedSky(g: Surface, wide: boolean): Surface & { globalAlpha: number } {
  const { sky, h } = base(wide)
  return {
    get globalAlpha() {
      return (g as CanvasRenderingContext2D).globalAlpha
    },
    set globalAlpha(v) {
      ;(g as CanvasRenderingContext2D).globalAlpha = v
    },
    get fillStyle() {
      return g.fillStyle
    },
    set fillStyle(c) {
      g.fillStyle = c
    },
    fillRect(x, y, w, b) {
      for (let j = Math.max(0, y); j < Math.min(h, y + b); j++) {
        let a = Math.max(0, x)
        const end = Math.min(width, x + w)
        while (a < end) {
          if (!sky[j * width + a]) {
            a++
            continue
          }
          const left = a
          while (a < end && sky[j * width + a]) a++
          g.fillRect(left, j, a - left, 1)
        }
      }
    },
  }
}
export function paintLand(g: Surface, wide: boolean, e: Environment, p: Palette = palette(e)) {
  const { data, colors, kinds, h } = base(wide)
  const { box, oval, line } = brush(g)
  const mapped = colors.map((c, i) => {
    const pair = kinds[i]
    if (!pair) return mix(c, '5a5481', 0.47 * e.dark)
    return p[pair[0]][pair[1]]
  })
  const rows: string[] = []
  const horizon = wide ? 45 : 29
  for (let y = 0; y < h; y++) {
    const band = Math.min(5, Math.floor((y * 6) / horizon))
    for (let x = 0; x < width; x++) {
      const pos = y * width + x,
        i = data[pos]
      const pair = kinds[i]
      let color = mapped[i]
      if (pair) {
        const [kind, tone] = pair
        if (kind === 'sky') color = p.sky[band]
        if (kind === 'tree') {
          if (e.season === 'Autumn' && Math.sin(x * 0.09 + y * 0.067) > 0.15)
            color = mix(color, tone >= 3 ? 'ffcc46' : 'b84224', 0.44 - 0.31 * e.dark)
          if (
            e.season === 'Spring' &&
            tone >= 2 &&
            (Math.cos(x * 0.17 + y * 0.13) > 0.53 || Math.sin(x * 0.11 - y * 0.16) > 0.7)
          )
            color = mix(color, p.flower[tone === 2 ? 2 : tone === 3 ? 2 : 0], 0.82 - e.dark * 0.18)
          if (tone >= 2 && e.chill) color = mix(color, p.snow[tone - 2], e.chill * (tone === 2 ? 0.76 : 1))
        }
        if (kind === 'flower' && e.chill) color = mix(color, p.snow[tone % 3], e.chill * 0.96)
        if (kind === 'wood' && tone >= 4 && e.chill && y > (wide ? 48 : 32))
          color = mix(color, p.snow[tone - 3], e.chill)
        if (kind === 'rock' && tone === 2 && e.chill) color = mix(color, p.snow[2], e.chill)
      }
      rows[x] = color
    }
    for (let x = 0; x < width;) {
      const start = x,
        c = rows[x]
      while (x < width && rows[x] === c) x++
      box(start, y, x - start, 1, '#' + c)
    }
  }
  // Blossom sprays are individual clusters of four and five petals.
  if (e.season === 'Spring')
    for (let i = 0; i < 80; i++) {
      const x = Math.round(seed(i * 13) * 54),
        y = Math.round(seed(3 + i * 8) * (wide ? 27 : 16))
      const a = i % 2 ? x : 197 - x
      if (kinds[data[y * width + a]]?.[0] !== 'tree') continue
      box(a - 1, y, 4, 2, '#' + p.flower[2])
      box(a, y - 1, 2, 4, '#' + p.flower[2])
      box(a, y, 2, 1, '#' + p.flower[0])
      box(a, y + 1, 1, 1, '#' + p.flower[1])
    }
  // Small ledges along the rails, posts and cut timber collect snow.
  opacity(g, e.chill, () => {
    // Snow pillows follow the front edge of the boughs.
    for (const [x, y, r] of [
      [7, 9, 13],
      [25, 14, 12],
      [44, 6, 14],
      [157, 7, 17],
      [180, 15, 12],
      [192, 4, 10],
    ]) {
      const b = wide ? y + 2 : y - 5
      oval(x, b + 3, r, 4, '#' + p.snow[0])
      oval(x, b + 1, r, 4, '#' + p.snow[1])
      oval(x - 2, b, r - 3, 3, '#' + p.snow[2])
      box(x + 4, b + 3, 4, 4, '#' + p.snow[1])
      box(x + 5, b + 6, 2, 3, '#' + p.snow[1])
    }
    const top = wide ? 16 : 0
    for (const start of [-2, 139]) {
      box(start + (start < 0 ? 22 : 0), 42 + top, 39, 2, '#' + p.snow[1])
      for (let x = start + 2; x < start + 61; x += 17) {
        if (x < 20 || x > 174) continue
        box(x, 38 + top, 6, 2, '#' + p.snow[2])
        box(x + 1, 37 + top, 4, 1, '#' + p.snow[2])
        box(x + 6, 43 + top, 2, 2, '#' + p.snow[1])
      }
    }
    if (wide)
      for (const [x, y] of [
        [18, 96],
        [177, 88],
      ]) {
        oval(x, y - 12, 9, 4, '#' + p.snow[1])
        oval(x - 1, y - 13, 8, 3, '#' + p.snow[2])
        box(x + 3, y - 10, 3, 4, '#' + p.snow[1])
      }
  })
  // Broken elongated shadows only on the grass, including between the posts.
  opacity(g, e.gold * (1 - e.cloud) * 0.36, () => {
    const y = wide ? 68 : 52
    for (const x of [36, 53, 141, 158, 175]) line(x, y - 1, x - 17, y + 5, 1, '#' + p.wood[0])
    if (wide) for (let i = 0; i < 6; i++) oval(174 - i * 7, 87 + i * 2, 16 - i, 2, '#' + p.tree[0])
  })
  // Seasonal ground cover, scattered rather than arranged in rows.
  if (wide)
    for (let i = 0; i < 43; i++) {
      const x = Math.floor(10 + seed(67 * i) * 176),
        y = 68 + Math.floor(seed(i * 41) * 106)
      if (e.season === 'Autumn') {
        box(x, y, 3, 1, '#' + p.tree[1])
        box(x + 1, y - 1, 2, 1, '#' + p.tree[i % 2 ? 3 : 4])
      } else if (e.season === 'Spring') box(x, y, 2, 1, '#' + p.flower[i % 2 ? 2 : 0])
    }
  if (wide && e.season === 'Autumn') {
    for (const [x, y] of [
      [58, 81],
      [66, 83],
      [139, 157],
      [145, 160],
      [39, 149],
    ]) {
      oval(x, y, 5, 1, '#' + p.turf[1])
      box(x - 1, y - 4, 3, 5, '#' + p.wood[5])
      oval(x, y - 5, 4, 2, '#' + p.tree[0])
      oval(x, y - 6, 4, 2, '#' + p.tree[2])
      box(x - 2, y - 7, 2, 1, '#' + p.flower[0])
      box(x + 2, y - 6, 1, 1, '#' + p.wood[5])
    }
  }
}
