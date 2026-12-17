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
const sideSteps = [0, 3, 5, 3, 0, -3, -5, -3]

// The first grip holds while the other reaches, then the weight reverses.
// Canvas travels left 1.6 logical pixels per exposure. Planted paws move right.
const traverse = [
  [5, 3, 39, 3, 0, 0],
  [7, 3, 41, 5, 1, 0],
  [9, 3, 42, 10, 2, 1],
  [10, 3, 39, 9, 2, 2],
  [11, 3, 36, 5, 1, 1],
  [13, 3, 33, 3, 0, 0],
  [12, 5, 35, 3, -1, 0],
  [7, 10, 37, 3, -2, 1],
  [4, 9, 38, 3, -2, 2],
  [4, 5, 39, 3, -1, 1],
]

export function sprite(pose: Pose, ms: number, leftWall = false, accent = 0) {
  const i = frameAt(pose, ms)
  const turn = pose === 'Wall turn',
    reach = pose === 'Ceiling grab'
  const transfer = turn || reach
  const down = pose === 'Descending',
    grip = pose === 'Grabbing',
    climb = pose === 'Climbing'
  const wall = down || grip || climb
  const hang = pose === 'Hanging',
    traverseNow = pose === 'Traversing',
    peek = pose === 'Looking down'
  const overhead = hang || traverseNow || peek
  const jump = pose === 'Jumping',
    land = pose === 'Landing',
    party = pose === 'Celebrating'
  const flip = down || turn || (leftWall && grip) || (land && i < 4)
  const ink = pixels(flip)
  const { box, oval, stroke, dot, flush, out } = ink
  if (pose === 'Walking' || pose === 'Running' || pose === 'Hopping') {
    const hop = pose === 'Hopping' ? [0, 0, 3, 7, 9, 6, 2, 0][i] : 0
    gait(ink, pose !== 'Walking', pose === 'Hopping' ? [0, 1, 2, 3, 4, 5, 6, 8][i] : i, hop, accent)
    if (hop) out.copyWithin(0, cell * hop).fill(0, out.length - cell * hop)
    return out
  }
  const bob = round[i % 8],
    wave = swing[i % 8]
  const step = sideSteps[(down ? 8 - i : i) % 8]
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
  const leap = joy && !wall && !overhead
  const lift = party || leap ? [0, 1, -1, -4, -5, -3, -1, 0][i] : held ? -3 : 0
  const tuck = sit
    ? [0, 1, 2, 3, 3, 3, 2, 1][i]
    : land
      ? [0, 0, 0, 1, 4, 3, 1, 0][i]
      : yawn
        ? [0, 1, 2, 2, 1, 0, 0, 0][i]
        : 0
  const turnFrame = turn ? 7 - i : i
  const swingFrame = traverse[i]
  let x = 25,
    y = 34 + lift,
    hx = 26,
    hy = 21 + tuck + lift + bob
  let left: Point | undefined, right: Point | undefined
  let lean = 0
  if (perk) {
    x = [20, 22, 24, 25][i]
    y = 34
    hx = [31, 30, 28, 26][i]
    hy = [27, 26, 23, 21][i]
  } else if (wall) {
    x = grip ? 29 : 29 + Math.sign(step)
    y = 31 + bob
    hx = x + 1
    hy = y - 12
    right = [grip ? 44 : 44 - Math.max(0, -wave), grip ? 13 : 13 + step]
  } else if (overhead) {
    if (traverseNow) {
      const [a, b, c, d, dx, dy] = swingFrame
      x = 23 + dx
      y = 32 + dy
      left = [a, b]
      right = [c, d]
    } else {
      x = 23 + wave
      y = 32 + bob
      left = [8, 3]
      right = [38, 3]
      if (peek) {
        x = [23, 23, 24, 26, 26, 25, 24, 23][i]
        left = [
          [8, 3],
          [7, 7],
          [6, 14],
          [9, 23],
          [12, 28],
          [9, 22],
          [6, 12],
          [8, 3],
        ][i] as Point
      }
    }
    hx = x
    hy = y - 12 + (peek ? Math.max(0, 3 - Math.abs(4 - i)) : 0)
  } else if (transfer) {
    const j = turnFrame
    x = [29, 29, 30, 29, 28, 26, 24, 23][j]
    y = [31, 30, 29, 30, 31, 33, 34, 33][j]
    hx = x + (j < 3 ? 1 : 0)
    hy = y - 12
    right = [
      [44, 12],
      [44, 7],
      [43, 3],
      [42, 3],
      [41, 3],
      [40, 3],
      [39, 3],
      [38, 3],
    ][j] as Point
    if (j >= 3)
      left = [
        [13, 26],
        [10, 17],
        [9, 10],
        [8, 5],
        [8, 3],
      ][j - 3] as Point
    lean = [4, 5, 6, 5, 3, 1, -1, 0][j]
  } else if (jump) {
    x = [24, 24, 24, 25, 26, 27, 28, 29][i]
    y = [35, 36, 35, 33, 31, 30, 31, 31][i]
    hx = x + [5, 5, 5, 5, 4, 3, 2, 1][i]
    hy = [28, 30, 30, 26, 22, 19, 18, 19][i]
    if (i > 2)
      right = [
        [39, 27],
        [42, 21],
        [43, 15],
        [44, 12],
        [44, 13],
      ][i - 3] as Point
  } else if (land && i < 4) {
    x = [29, 28, 26, 24][i]
    y = [31, 31, 32, 34][i]
    hx = x + 1
    hy = y - 12
    right = [
      [44, 13],
      [42, 16],
      [39, 22],
      [36, 29],
    ][i] as Point
  }
  if (held || relaxed) {
    hx += Math.sign(wave)
    hy += relaxed ? 2 : 1
    lean = -wave
  }
  if (accent === 7) hx += wave
  if (grumpy) hx -= 2
  if (wavePaw && wall) hx -= 2
  const flick =
    pose === 'Tail flick'
      ? [0, -2, -4, -2, 4, 3, -1, 0][i]
      : accent === 1
        ? 3
        : overhead
          ? swing[(i + 6) % 8]
          : Math.sign(wave)
  const tailSide = overhead
    ? -1
    : turn
      ? 1
      : reach
        ? [1, 1, 0.8, 0.55, 0.18, -0.4, -0.75, -1][turnFrame]
        : land
          ? [1, 1, 0.8, 0.5, -0.4, 0.15, 0.65, 1][i]
          : 1
  const root = Math.round(x - 7 * tailSide)
  const extent = Math.max(0, Math.min(1, tailSide > 0 ? (root - 1) / 16 : (46 - root) / 16))
  lightning(ink, root, y + 4, flick, tailSide * extent)

  function reachPaw(a: number, b: number, [px, py]: Point) {
    const ex = Math.round((a + px) / 2) + Math.sign(px - a) * 2
    const ey = Math.round((b + py) / 2)
    stroke(a, b, ex, ey, 2, 3)
    stroke(ex, ey, px, py, 2, 3)
    stroke(a, b, ex, ey, 1, 2)
    stroke(ex, ey, px, py, 1, 2)
    oval(px, py, py === 3 ? 3 : 2, 2, 2)
    box(px - 1, py - 1, 2, 1, 7)
    if (py === 3) {
      dot(px - 1, py - 2, 4)
      dot(px + 1, py - 2, 4)
    }
    if (px === 44) {
      dot(px + 2, py - 1, 4)
      dot(px + 2, py + 1, 4)
    }
    flush()
  }
  if (left) reachPaw(x - 7, y - 3, left)
  if (right) reachPaw(x + 7, y - 3, right)
  const wallFeet = wall || transfer || (jump && i >= 5) || (land && i < 3)
  const dangling = overhead || transfer
  const rest = !(wallFeet || dangling || jump || party || held || leap || (land && i < 4))
  for (const s of [-1, 1]) {
    let fx = x + s * (sit ? 9 : 7),
      fy = 45
    if (wallFeet) {
      fx = s > 0 ? 43 : 38
      fy = y + 6 + s * (grip ? 3 : step)
      if (climb || down) fx = s > 0 ? 43 - Math.max(0, wave) * 2 : 39 + Math.max(0, wave) * 2
      if (transfer) {
        const j = turnFrame
        fx = (s > 0 ? [43, 43, 43, 43, 41, 37, 32, 29] : [38, 37, 36, 33, 28, 22, 18, 17])[j]
        fy = (s > 0 ? [40, 39, 38, 38, 39, 41, 44, 44] : [34, 35, 37, 39, 42, 44, 43, 43])[j]
      } else if (jump) {
        fx = s > 0 ? [34, 39, 43][i - 5] : [24, 30, 36][i - 5]
        fy = s > 0 ? 41 : 39
      } else if (land) {
        fx = (s > 0 ? [43, 40, 36] : [38, 32, 25])[i]
        fy = 40 + s * 2
      }
    } else if (dangling) {
      fx = x + s * 6 + (traverseNow ? swingFrame[4] : wave)
      fy = y + 12 + s * (traverseNow ? swingFrame[4] : 1)
    } else if (jump) {
      fx = x - 5 + s * 5
      fy = [45, 45, 45, 44, 43][i]
    } else if (party) fy = Math.min(45, 45 + lift + s * wave)
    if (leap || held) {
      fy = (held ? 47 : 44) + lift + s * Math.sign(wave)
      fx = x + s * (held ? 5 : 7) + wave
    }
    fy = Math.min(fy, 45)
    if (!rest) stroke(x + s * 4, y + 5, fx, fy - 1, 2, 3)
    oval(fx, fy, wallFeet ? 3 : 2, 1, 3)
    box(fx - 1, fy - 1, 4, 1, 2)
    dot(fx + 1, fy + 1, 4)
  }

  // A single curved contour joins the cheeks to a low, broad rump.
  const widths = [8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 12, 12, 12, 12, 12, 12, 11, 11, 10, 8, 6]
  widths.forEach((v, j) => {
    const yy = y - 11 + j
    const r =
      v +
      (sit || tuck >= 3 ? 1 : 0) -
      (wall || overhead || transfer ? 2 : 0) -
      (dangling && j >= 18 ? 2 : 0)
    const a = x + Math.round((lean * j) / 22) - r
    box(a, yy, r * 2 + 1, 1, 3)
    if (j < 20) box(a + 2, yy, r * 2 - 2, 1, 2)
    if (j > 15 && j < 20) box(a + 2, yy, j - 15, 1, 3)
  })
  if (!overhead) {
    box(x - 10, y - 2, 4, 2, 5)
    box(x - 11, y + 2, 4, 2, 5)
  }
  // Fold the ears towards the crown between the two load-bearing arms.
  for (const side of [-1, 1]) {
    const a = hx + side * 6,
      b = hy - 5
    let u = a + side * (side < 0 ? 8 : 5),
      v = b - (side < 0 ? 10 : 12)
    if (wall || transfer || overhead) {
      const f = overhead ? 1 : transfer ? turnFrame / 7 : 0
      u = a + side * Math.round((side < 0 ? 8 : 2) * (1 - f) - f * 2)
      v = b - Math.round(10 + 2 * f)
    }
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
  const glance = perk
    ? 4 - i
    : look
      ? Math.sign(wave) * 2
      : overhead
        ? -1
        : wall || jump || transfer
          ? 2
          : 1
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
      ey = hy + (peek && i >= 2 && i <= 5 ? 2 : 0)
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
  } else if (party || jump || pose === 'Idle' || hang || spark) {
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
  if (!overhead && !(transfer && turnFrame >= 3)) {
    if (wall || transfer || (jump && i >= 3) || (land && i < 4)) {
      const front: Point = jump
        ? [40 + Math.min(i - 3, 4), [35, 32, 29, 28, 29][i - 3]]
        : land
          ? ([
              [44, 29],
              [42, 31],
              [38, 33],
              [34, 35],
            ][i] as Point)
          : transfer
            ? [44, 29 - turnFrame * 2]
            : [grip ? 44 : 44 - Math.max(0, wave), y - 2 - (grip ? bob : Math.round(step * 0.75))]
      if (wavePaw && i > 0 && i < 7) reachPaw(x - 6, y + 1, [x - 14 - wave, y - 6 + wave])
      else reachPaw(x + 3, y + 1, front)
    } else
      for (const side of [-1, 1]) {
        const greet = wavePaw && (side === 1 || joy) && i > 0 && i < 7
        const up = party || (look && side === 1) || spark || greet
        const a = perk ? x + side * 5 + 3 * (3 - i) : jump ? x + 5 + side * 4 : x + side * (up ? 10 : 7)
        const b = perk ? 35 - i : jump ? y + 2 : y - 2 + tuck
        const px = held
          ? x + side * 11 - wave
          : grumpy
            ? x - side * 2
            : greet
              ? x + side * (14 + wave)
              : perk
                ? a + 3 - i
                : wash
                  ? x + side * 5
                  : jump
                    ? x + 8 + side * 4
                    : up
                      ? x + side * 14
                      : x + side * 5
        const py = held
          ? y + 4 + side * Math.sign(wave)
          : grumpy
            ? y + 2 + side
            : greet
              ? y - [1, 5, 9, 6, 10, 7, 5, 1][i]
              : perk
                ? [44, 41, 38, 35][i]
                : wash
                  ? hy + [10, 6, 1, 4, 0, 3, 6, 10][i]
                  : jump
                    ? 42
                    : up
                      ? y - 5 - side * wave
                      : b + 3 + bob
        stroke(a, b, px, py, 2, 2)
        oval(px, py, 2, 2, 2)
        box(px - 1, py + 2, 3, 1, 3)
        dot(px + 1, py + 1, 4)
        flush(up ? 1 : 4)
        if (!up && !wash) {
          oval(a, b, 2, 2, 2)
          flush(0)
        }
      }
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
    flush(0)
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
