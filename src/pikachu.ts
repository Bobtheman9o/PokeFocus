import type { Pose } from './session'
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
type Point = [number, number]
type Pixels = Map<number, number>
const key = (x: number, y: number) => (y + 64) * 256 + x + 64
const cadence = (pose: Pose) =>
  pose === 'Running'
    ? 70
    : ['Traversing', 'Climbing', 'Descending', 'Celebrating'].includes(pose)
      ? 95
      : 145

export function sprite(pose: Pose, ms: number, leftWall = false) {
  const running = pose === 'Running',
    ascending = pose === 'Climbing',
    down = pose === 'Descending'
  const grip = pose === 'Grabbing',
    wall = ascending || down || grip
  const crossing = pose === 'Traversing',
    hang = pose === 'Hanging' || crossing
  const party = pose === 'Celebrating',
    jump = pose === 'Jumping',
    sit = pose === 'Sitting'
  const landing = pose === 'Landing',
    look = pose === 'Looking'
  const flip = down || hang || leftWall
  const frame = Math.floor(ms / cadence(pose))
  const wave = [0, 1, 2, 1, 0, -1, -2, -1][frame % 8]
  const bob = [0, 1, 1, 1, 0, 0, 0, 0][frame % 8]
  const step = [0, 3, 5, 3, 0, -3, -5, -3][frame % 8]
  const part = Math.floor((ms % 400) / 100)
  const crouch = landing ? [1, 4, 3, 0][part] : sit ? 3 : jump ? [2, 0, -2, -1][part] : 0
  const leap = party ? [0, 1, 0, -3, -5, -4, -1, 0][frame % 8] : 0
  const lean = wall ? 4 : running ? 2 : 0
  const x = 25 + lean + (hang ? Math.sign(wave) : 0)
  const y = wall
    ? 29 + bob
    : hang
      ? 25 + bob
      : 32 + crouch + leap + (running ? [0, -1, -2, -1][frame % 4] : 0)
  const hx = x + (wall ? 1 : running ? 3 : 1) + (look ? Math.sign(wave) : 0)
  const hy = y - (running ? 8 : 10) + (running || party || landing ? 0 : bob)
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
  function flush(outline = true) {
    function put(k: number, c: number) {
      const x = (k & 255) - 64,
        y = (k >> 8) - 64
      if (x >= 0 && x < cell && y >= 0 && y < cell) out[y * cell + (flip ? cell - 1 - x : x)] = palette[c]
    }
    if (outline)
      for (const k of pixels.keys()) {
        put(k - 1, 1)
        put(k + 1, 1)
        put(k + 256, 1)
        put(k - 256, 1)
      }
    for (const [k, c] of pixels) put(k, c)
    pixels = new Map()
  }
  // Lightning tail with an articulated base, a dark root and a lit top edge.
  const tx = x - 7,
    ty = y + 4
  const wag = running ? wave : Math.sign(wave)
  function tail(points: Point[], c: number) {
    poly(
      points.map(([a, b]) => [tx + a, ty + b + (b < -9 ? wag * 2 : 0)]),
      c,
    )
  }
  tail(
    [
      [2, 2],
      [-7, 1],
      [-5, -4],
      [-12, -5],
      [-10, -10],
      [-16, -12],
      [-15, -21],
      [-4, -15],
      [-7, -9],
      [-4, -8],
      [-6, -5],
      [-1, -5],
      [-3, -1],
      [2, 0],
    ],
    3,
  )
  tail(
    [
      [-15, -20],
      [-5, -15],
      [-7, -10],
      [-10, -11],
      [-15, -13],
    ],
    2,
  )
  tail(
    [
      [-15, -20],
      [-6, -15],
      [-15, -18],
    ],
    7,
  )
  tail(
    [
      [2, 2],
      [-7, 1],
      [-5, -4],
      [-2, -3],
      [-3, -1],
      [2, 0],
    ],
    5,
  )
  flush()
  // Back paws reach and tuck independently of the torso.
  function foot(a: number, b: number, dx: number, dy: number) {
    stroke(a, b, dx, dy, 2, 3)
    oval(dx, dy, 3, 2, 2)
    box(dx - 2, dy + 1, 5, 1, 3)
    dot(dx + 2, dy, 4)
    flush()
  }
  for (const side of [-1, 1]) {
    const a = x + side * 4,
      b = y + 5
    if (wall) foot(a, b, side === 1 ? 43 : 36, y + 6 + side * (grip ? 3 : step))
    else if (hang) foot(a, b, x + side * 5 + wave, y + 12 + side * (crossing ? Math.round(step / 2) : 1))
    else if (running) foot(a, b, x + side * 4 + side * step, y + 10 + side * wave)
    else if (jump || party) foot(a, b, x + side * 7, Math.min(44, y + 9 + side * wave))
    else foot(a, b, x + side * (sit ? 8 : 6), 44)
  }
  oval(x, y + 1, 9, sit || landing ? 7 : 9, 3)
  oval(x + 1, y, 8, sit || landing ? 6 : 8, 2)
  oval(x + 2, y + 3, 5, 4, 7)
  box(x - 8, y - 2, 4, 2, 5)
  box(x - 8, y + 2, 3, 2, 5)
  flush()
  function paw(ax: number, ay: number, px: number, py: number) {
    stroke(ax, ay, px, py, 2, 3)
    stroke(ax + 1, ay - 1, px, py - 1, 1, 2)
    oval(px, py, 2, 2, 2)
    box(px - 1, py - 1, 2, 1, 7)
    dot(px + 1, py + 1, 4)
    flush()
  }
  if (hang) {
    for (const side of [-1, 1]) {
      const px = 25 + side * 9 + (crossing ? side * step : 0)
      paw(x + side * 6, y - 3, px, 3 + (crossing ? Math.max(0, side * wave) * 2 : 0))
    }
  }
  if (wall) paw(x + 5, y - 3, 44, y - 16 + (grip ? bob : step))
  // Crown, ears and cheeks share one outline. Rounded stair steps are
  // deliberate, even in the outer silhouette of the three-quarter face.
  for (const side of [-1, 1]) {
    const a = hx + side * 6,
      b = hy - 5
    const spread = hang ? 10 : wall && side > 0 ? 2 : running ? (side < 0 ? 12 : 6) : side < 0 ? 8 : 5
    const top = hang ? 5 : running ? (side < 0 ? 4 : 9) : side < 0 ? 10 : 12
    const u = a + side * spread + (running ? -2 : 0) + Math.sign(wave)
    const v = Math.max(1, b - top + (side < 0 ? bob : -bob) + (look ? side * 2 : 0))
    const dx = u - a,
      dy = v - b
    for (let i = 0; i <= 12; i++) {
      const r = i > 10 ? 0 : i > 8 ? 1 : i < 2 ? 1 : 2
      const cx = a + Math.round((dx * i) / 12),
        cy = b + Math.round((dy * i) / 12)
      oval(cx, cy, r, r, i >= 7 ? 6 : 2)
      if (i < 7) dot(cx - 1, cy, 3)
    }
  }
  const spans = [6, 8, 9, 10, 10, 11, 11, 11, 12, 12, 12, 11, 10, 9, 7, 5]
  spans.forEach((r, i) => {
    const yy = hy + i - 7
    box(hx - r, yy, 2 * r + 1, 1, 3)
    if (i < 14) box(hx - r + (i > 5 ? 2 : 1), yy, 2 * r - (i > 9 ? 2 : 1), 1, 2)
  })
  box(hx - 5, hy - 6, 7, 1, 7)
  box(hx - 7, hy - 5, 3, 1, 7)
  const glance = look ? Math.sign(wave) * 2 : 0
  const face = hx + (wall ? 2 : 1) + glance
  const closed =
    pose === 'Blinking' ? ms % 900 < 310 : party || (landing && part === 1) || (sit && bob === 1)
  for (const side of [-1, 1]) {
    const ex = face + side * 5,
      ey = hy
    const cheek = hx + side * 9
    oval(cheek, hy + 4, 2, 2, 10)
    oval(cheek, hy + 3, 2, 2, 9)
    box(cheek - 1, hy + 2, 2, 1, 12)
    if (closed) {
      box(ex - 1, ey, 3, 1, 1)
      dot(ex - 2, ey + 1, 1)
      dot(ex + 2, ey + 1, 1)
    } else {
      oval(ex, ey, 1, 2, 6)
      box(ex - 1, ey - 1, 1, 2, 13)
      dot(ex, ey - 1, 13)
      dot(ex, ey + 1, 5)
    }
  }
  box(face, hy + 1, 2, 1, 1)
  if (party || jump || running || pose === 'Idle' || hang) {
    box(face - 2, hy + 3, 5, 2, 11)
    box(face - 1, hy + 5, 3, 1, 11)
    box(face - 1, hy + 4, 3, 1, 12)
    box(face, hy + 5, 2, 1, 12)
  } else {
    box(face - 2, hy + 4, 2, 1, 1)
    dot(face, hy + 3, 1)
    box(face + 1, hy + 4, 2, 1, 1)
  }
  flush()
  if (wall) paw(x + 3, y + 1, 44, y - 1 - (grip ? bob : Math.round(step * 0.65)))
  else if (hang) {
    // Redraw fingertips in front of the ears.
    for (const side of [-1, 1]) {
      const px = 25 + side * 9 + (crossing ? side * step : 0)
      const py = 3 + (crossing ? Math.max(0, side * wave) * 2 : 0)
      oval(px, py, 3, 2, 2)
      box(px - 1, py - 1, 3, 1, 7)
      flush()
    }
  } else
    for (const side of [-1, 1]) {
      const a = x + side * 6,
        b = y - 1
      if (party || jump) paw(a, b, x + side * 13, y - 6 - wave * side)
      else if (running) paw(a, b, x + side * 7 - side * step, y + 1 - side * wave)
      else if (look && side === 1) paw(a, b, x + 10, y - 4 - bob)
      else paw(a, b, x + side * (sit ? 3 : 4), y + 3 + bob)
    }
  if (party || (running && wave !== 0)) {
    const a = party ? 6 : 5,
      b = party ? 7 + bob * 3 : 43 - bob
    box(a - 2, b, 5, 1, party ? 14 : 8)
    box(a, b - 2, 1, 5, party ? 14 : 8)
    if (party) {
      box(40, 11 - wave, 5, 1, 14)
      box(42, 9 - wave, 1, 5, 14)
    }
    flush(false)
  }
  return out
}

// Rasterize each distinct pose only once per renderer.
const atlas = new Map<string, ImageData>()
export function frameKey(pose: Pose, ms: number, leftWall: boolean) {
  const phase =
    pose === 'Jumping' || pose === 'Landing'
      ? Math.floor((ms % 400) / 100)
      : pose === 'Blinking'
        ? Number(ms % 900 < 310)
        : 0
  return [pose, Math.floor(ms / cadence(pose)) % 8, phase, +leftWall].join(':')
}
export function paint(ctx: CanvasRenderingContext2D, pose: Pose, tick: number, leftWall: boolean) {
  const key = frameKey(pose, tick, leftWall)
  let image = atlas.get(key)
  if (!image) {
    image = ctx.createImageData(cell, cell)
    new Uint32Array(image.data.buffer).set(sprite(pose, tick, leftWall))
    atlas.set(key, image)
  }
  ctx.imageSmoothingEnabled = false
  ctx.putImageData(image, 0, 0)
}
