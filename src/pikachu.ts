import { arm, surfacePose } from './anatomy'
import { mouseClimb } from './wallArt'
import { type Pose, frameAt } from './clips'
import { pixels, type Point, type Ink } from './pixels'
import { cell } from './route'
import { gait } from './gaits'

// The portrait's silhouette is continuous from cheek to haunch. Fill the
// belly and face on one layer, then suggest the tucked paws with amber lines.
function lightning(ink: Ink, x: number, y: number, wag: number, side: number) {
  const { poly, flush } = ink
  function tail(shape: Point[], color: number) {
    poly(
      shape.map(([a, b]) => [x + Math.round(a * side), y + b + (b < -9 ? wag : 0)]),
      color,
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
}
const round = [0, 1, 1, 1, 0, 0, 0, 0]
const swing = [0, 1, 2, 1, 0, -1, -2, -1]

export function sprite(pose: Pose, ms: number, leftWall = false, accent = 0) {
  const i = frameAt(pose, ms)
  const turn = surfacePose(pose, i, leftWall)
  if (turn) return mouseClimb(pose, i, turn, accent)
  const jump = pose === 'Jumping',
    land = pose === 'Landing',
    party = pose === 'Celebrating'
  const ink = pixels()
  const { box, oval, dot, flush, out } = ink
  if (pose === 'Walking' || pose === 'Running' || pose === 'Hopping') {
    const hop = pose === 'Hopping' ? [0, 0, 3, 7, 9, 6, 2, 0][i] : 0
    gait(ink, pose !== 'Walking', pose === 'Hopping' ? [0, 1, 2, 3, 4, 5, 6, 8][i] : i, hop, accent)
    if (hop) out.copyWithin(0, cell * hop).fill(0, out.length - cell * hop)
    return out
  }
  const bob = round[i % 8],
    wave = swing[i % 8]
  const look = pose === 'Looking',
    sit = pose === 'Sitting',
    wash = pose === 'Washing'
  const perk = pose === 'Perking up'
  const yawn = pose === 'Yawning',
    spark = pose === 'Sparks',
    twitch = pose === 'Ear twitch'
  const joy = accent === 8,
    held = accent === 6,
    grumpy = accent === 5,
    relaxed = accent === 4
  const wavePaw = accent === 3 || joy
  const leap = joy
  const lift = party || leap ? [0, 1, -1, -4, -5, -3, -1, 0][i] : held ? -3 : 0
  const tuck = sit
    ? [0, 1, 2, 3, 3, 3, 2, 1][i]
    : land
      ? [0, 0, 0, 1, 4, 3, 1, 0][i]
      : yawn
        ? [0, 1, 2, 2, 1, 0, 0, 0][i]
        : 0
  let x = 25,
    y = 34 + lift,
    hx = 26,
    hy = 21 + tuck + lift + bob

  let lean = 0
  if (perk) {
    x = [20, 22, 24, 25][i]
    y = 34
    hx = [31, 30, 28, 26][i]
    hy = [27, 26, 23, 21][i]
  } else if (jump && !held) {
    x = [24, 24, 24, 25, 26, 27, 28, 29][i]
    y = [35, 36, 35, 33, 31, 30, 31, 31][i]
    hx = x + [5, 5, 5, 5, 4, 3, 2, 1][i]
    hy = [28, 30, 30, 26, 22, 19, 18, 19][i]
  }
  if (held || relaxed) {
    hx += Math.sign(wave)
    hy += relaxed ? 2 : 1
    lean = -wave
    if (held && jump) {
      hy += i - 1
      y += i - 2
    }
  }
  if (accent === 7) hx += wave
  if (grumpy) hx -= 2

  const flick = pose === 'Tail flick' ? [0, -2, -4, -2, 4, 3, -1, 0][i] : accent === 1 ? 3 : Math.sign(wave)
  lightning(ink, x - 7, y + 4, flick, Math.min(1, (x - 8) / 16))
  for (const d of [-1, 1]) {
    const fx = x + d * (sit ? 9 : 7) + (held ? wave : jump ? -4 : 0)
    const fy = Math.min(
      45,
      held
        ? 43 + d * Math.sign(wave)
        : party || leap
          ? 45 + lift + d * wave
          : jump
            ? [45, 45, 45, 44, 43][i]
            : 45,
    )
    oval(fx, fy - 2, 3, 3, 3)
    box(fx - 2, fy - 3, 5, 3, 2)
    box(fx - 1, fy - 3, 3, 1, 7)
    dot(fx + 1, fy, 4)
  }
  // A single curved contour joins the cheeks to a low, broad rump.
  const widths = [8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 12, 12, 12, 12, 12, 12, 11, 11, 10, 8, 6]
  widths.forEach((v, j) => {
    const yy = y - 11 + j
    const r = v + (sit || tuck >= 3 ? 1 : 0)
    const a = x + Math.round((lean * j) / 22) - r
    box(a, yy, r * 2 + 1, 1, 3)
    if (j < 20) box(a + 2, yy, r * 2 - 2, 1, 2)
    if (j > 15 && j < 20) box(a + 2, yy, j - 15, 1, 3)
  })
  {
    box(x - 10, y - 2, 4, 2, 5)
    box(x - 11, y + 2, 4, 2, 5)
  }
  for (const side of [-1, 1]) {
    const a = hx + side * 6,
      b = hy - 5
    let u = a + side * (side < 0 ? 8 : 5),
      v = b - (side < 0 ? 10 : 12)

    if (jump) {
      u -= Math.max(0, 7 - i)
      v += Math.max(0, 6 - i * 2)
    }
    if (perk) u -= Math.floor((3 - i) * 1.5)
    if (accent === 1 && side < 0) v += 2
    if (relaxed || grumpy || held) {
      v += 4 + side * wave
      u += side * 2
    }
    if (accent === 7 && side === 1) v += 5
    if (twitch && side < 0) {
      u -= [0, 1, 3, 0, 3, 1, 0, 0][i]
      v += [0, 2, 5, 0, 6, 2, 0, 0][i]
    }
    if (look) v += side * 2
    v = Math.max(1, v + (side < 0 ? bob : -bob) + Math.floor(tuck / 2))
    u += Math.sign(wave)
    for (let n = 0; n <= 12; n++) {
      const r = n > 10 ? 0 : n > 8 ? 1 : n < 2 ? 1 : 2
      const cx = a + Math.round(((u - a) * n) / 12),
        cy = Math.max(1 + r, b + Math.round(((v - b) * n) / 12))
      oval(cx, cy, r, r, n >= 7 ? 6 : 2)
      if (n < 7) dot(cx - 1, cy, 3)
    }
  }
  const spans = [6, 8, 9, 10, 10, 11, 11, 11, 12, 12, 12, 11, 10, 9, 7, 5]
  spans.forEach((r, j) => {
    const yy = hy + j - 7
    box(hx - r, yy, 2 * r + 1, 1, 3)
    box(hx - r + (j > 5 ? 2 : 1), yy, 2 * r - (j > 9 ? 2 : 1), 1, 2)
  })
  box(hx - 5, hy - 6, 7, 1, 7)
  box(hx - 7, hy - 5, 3, 1, 7)
  const glance = perk ? 4 - i : look ? Math.sign(wave) * 2 : jump ? 2 : 1
  const face = hx + glance
  const closed =
    pose === 'Blinking'
      ? i === 2 || i === 3
      : party ||
        (land && i === 4) ||
        (sit && bob === 1) ||
        (wash && i > 0 && i < 7) ||
        (yawn && i > 1 && i < 6) ||
        (spark && i === 3)
  for (const side of [-1, 1]) {
    const ex = face + side * 5,
      ey = hy
    const cheek = hx + side * 9
    oval(cheek, hy + 4, 2, 2, 10)
    oval(cheek, hy + 3, 2, 2, 9)
    box(cheek - 1, hy + 2, 2, 1, 12)
    if (grumpy) {
      box(ex - 2, ey, 5, 1, 1)
      box(ex + side, ey - 1, 2, 1, 1)
      dot(ex, ey + 1, 1)
    } else if (closed || accent === 2 || relaxed || joy || (accent === 3 && i >= 3 && i <= 4)) {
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
  if (held || accent === 7) {
    oval(face, hy + 5, 1, 2, 11)
    dot(face, hy + 6, 12)
  } else if (grumpy) {
    box(face - 2, hy + 4, 5, 1, 1)
    dot(face - 3, hy + 5, 1)
    dot(face + 3, hy + 5, 1)
  } else if (yawn && i > 0 && i < 7) {
    const r = [0, 1, 2, 3, 3, 2, 1, 0][i]
    oval(face, hy + 5, r, r, 11)
    box(face - 1, hy + 4 + r, 3, 1, 12)
  } else if (party || jump || pose === 'Idle' || spark) {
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

  for (const d of [-1, 1]) {
    const waving = wavePaw && (d === 1 || joy) && i > 0 && i < 7
    const up = party || spark || waving || (look && d === 1)
    const cleaning = wash && i > 0 && i < 7
    const style =
      held || jump
        ? 'down'
        : grumpy
          ? 'curl'
          : cleaning
            ? 'wash'
            : up
              ? wave * d > 0 || party
                ? 'wave'
                : 'reach'
              : 'rest'
    const a = x + d * (up ? 9 : grumpy ? 5 : 7) + (perk ? 3 - i : 0)
    const b = y - 2 + (up ? -1 : cleaning ? -2 + Math.sign(wave) * d : tuck + bob)
    arm(ink, 'pika', style, a, b, d)
  }
  if (party || (spark && i > 0 && i < 7)) {
    for (const s of [-1, 1]) {
      const a = party ? (s < 0 ? 6 : 42) : hx + s * (15 + bob * 2),
        b = party ? 9 + wave * s : hy + 3 + wave * s
      box(a - 2, b, 5, 1, 14)
      box(a, b - 2, 1, 5, 14)
      dot(a, b, 13)
      if (spark) {
        dot(a + 2, b - 3, 4)
        dot(a - 3, b + 1, 4)
      }
    }
    flush(0, true)
  }
  return out
}
const atlas = new Map<string, ImageData>()
export function frameKey(pose: Pose, ms: number, leftWall: boolean, accent = 0) {
  return [pose, frameAt(pose, ms), +leftWall, accent].join(':')
}
export function paint(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  tick: number,
  leftWall = false,
  accent = 0,
) {
  const key = frameKey(pose, tick, leftWall, accent)
  let image = atlas.get(key)
  if (!image) {
    image = ctx.createImageData(cell, cell)
    new Uint32Array(image.data.buffer).set(sprite(pose, tick, leftWall, accent))
    atlas.set(key, image)
  }
  ctx.imageSmoothingEnabled = false
  ctx.putImageData(image, 0, 0)
}
