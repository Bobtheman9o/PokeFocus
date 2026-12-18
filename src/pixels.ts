import { cell } from './route'

// Hand-pixelled parts based on art/pikachu-reference.webp. Coordinates are
// logical pixels. Drawing the silhouettes first keeps a single dark contour.
const colors = [
  '00000000',
  '382430',
  'ffdf32',
  'ffb52e',
  'df8125',
  '913e29',
  '302432',
  'ffed70',
  'fff9db',
  'ed3931',
  'bd2630',
  '782535',
  'ff7162',
  'ffffff',
  'fff56c',
]
const palette = colors.map((c, i) =>
  i ? parseInt(c.slice(4, 6) + c.slice(2, 4) + c.slice(0, 2), 16) | 0xff000000 : 0,
)
// Cosmetic layers are visible but never become native input targets.
const masks = new WeakMap<Uint32Array, Uint32Array>()
export const bodyPixels = (rgba: Uint32Array) => masks.get(rgba) ?? rgba
export function recordMask(rgba: Uint32Array, mask: Uint32Array) {
  masks.set(rgba, mask)
}
// Diagnostic for exhaustive frame checks, including pixels outside the output buffer.
let audit: ((x: number, y: number, color: number) => void) | undefined
export function auditPixels(report?: typeof audit) {
  audit = report
}
export type Point = [number, number]
type Pixels = Map<number, number>
const key = (x: number, y: number) => (y + 64) * 256 + x + 64
export function pixels(flip = false, ink = palette) {
  const out = new Uint32Array(cell * cell)
  let pixels: Pixels = new Map()
  function dot(x: number, y: number, c: number) {
    pixels.set(key(x, y), c)
  }
  function box(x: number, y: number, w: number, h: number, c: number) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c)
  }
  function oval(cx: number, cy: number, rx: number, ry: number, c: number) {
    for (let j = -ry; j <= ry; j++) {
      const n = Math.floor((rx + 0.45) * Math.sqrt(1 - (j / (ry + 0.35)) ** 2))
      box(cx - n, cy + j, 2 * n + 1, 1, c)
    }
  }
  function poly(points: Point[], c: number) {
    const ys = points.map((p) => p[1])
    for (let j = Math.min(...ys); j < Math.max(...ys); j++) {
      const hits: number[] = []
      points.forEach(([a, b], i) => {
        const [u, v] = points[(i + 1) % points.length]
        if (b > j !== v > j) hits.push(Math.round(a + ((u - a) * (j + 0.5 - b)) / (v - b)))
      })
      hits.sort((a, b) => a - b)
      for (let i = 0; i < hits.length; i += 2) box(hits[i], j, hits[i + 1] - hits[i], 1, c)
    }
  }
  function stroke(a: number, b: number, u: number, v: number, r: number, c: number) {
    const n = Math.max(Math.abs(u - a), Math.abs(v - b), 1)
    for (let i = 0; i <= n; i++)
      oval(Math.round(a + ((u - a) * i) / n), Math.round(b + ((v - b) * i) / n), r, r, c)
  }
  let body: Uint32Array | undefined
  function flush(outline = 1, decoration = false) {
    if (decoration && !body) {
      body = out.slice()
      recordMask(out, body)
    }
    function put(k: number, c: number) {
      const x = (k & 255) - 64,
        y = (k >> 8) - 64
      if (audit && (x < 0 || x >= cell || y < 0 || y >= cell || !ink[c])) audit(x, y, c)
      if (x >= 0 && x < cell && y >= 0 && y < cell) {
        const index = y * cell + (flip ? cell - 1 - x : x)
        out[index] = ink[c]
        if (body && !decoration) body[index] = ink[c]
      }
    }
    if (outline)
      for (const k of pixels.keys()) {
        put(k - 1, outline)
        put(k + 1, outline)
        put(k + 256, outline)
        put(k - 256, outline)
      }
    for (const [k, c] of pixels) put(k, c)
    pixels = new Map()
  }
  return { dot, box, oval, poly, stroke, flush, out }
}
export type Ink = ReturnType<typeof pixels>
