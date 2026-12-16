import type { Ink, Point } from './pixels'

// art/running-reference.png is the compressed pose (exposure 9). The drawing
// opens into a longer silhouette through push-off and folds over the front
// paw again on impact. Contact toes retreat 4 pixels per run frame, 2 per walk.
type Key = [
  rump: Point,
  muzzle: Point,
  crown: number,
  tipY: number,
  earLift: number,
  hind: Point,
  fore: Point,
  farHind: Point,
  farFore: Point,
]
// prettier-ignore
const run:Key[]=[
  [[23,34],[44,34],26,10,6,[21,46],[29,43],[17,46],[34,42]],
  [[21,34],[44,33],26,11,6,[17,46],[34,42],[13,46],[38,41]],
  [[19,32],[45,31],25,11,5,[13,46],[39,40],[ 9,44],[42,39]],
  [[17,30],[45,29],23,10,4,[ 9,44],[43,38],[ 5,41],[38,40]],
  [[16,28],[45,29],21, 8,4,[ 5,39],[44,38],[ 8,37],[39,41]],
  [[17,28],[45,32],20, 7,3,[ 7,36],[42,42],[12,37],[38,46]],
  [[19,29],[45,35],20, 7,4,[12,38],[39,46],[17,39],[34,46]],
  [[22,32],[44,37],22, 7,5,[17,40],[35,46],[22,42],[30,46]],
  [[25,33],[45,36],25,10,5,[24,41],[31,46],[26,40],[28,44]],
  [[25,33],[44,35],25, 9,6,[25,46],[27,46],[21,46],[29,42]],
]
// prettier-ignore
const walk:Key[]=[
  [[21,34],[43,32],26, 8,10,[21,46],[37,46],[13,46],[29,46]],
  [[20,33],[43,31],25, 7,10,[19,46],[35,46],[15,44],[30,43]],
  [[20,33],[44,31],25, 6, 9,[17,46],[33,46],[19,43],[33,42]],
  [[21,34],[44,32],26, 6, 9,[15,46],[31,46],[22,44],[36,44]],
  [[22,34],[43,33],26, 7, 9,[13,46],[29,46],[21,46],[37,46]],
  [[22,33],[43,32],25, 8,10,[15,44],[30,43],[19,46],[35,46]],
  [[21,33],[44,31],25, 9,11,[19,43],[33,42],[17,46],[33,46]],
  [[21,34],[44,31],26, 9,11,[22,44],[36,44],[15,46],[31,46]],
]

// The tail has a broad yellow blade, a narrow return and a dark stepped
// root. When the rump moves back, the joint folds up over the hips.
function bolt(ink: Ink, hip: number, h: number, tip: number) {
  const { stroke, poly, box, flush } = ink
  const rootX = hip - 5,
    rootY = h - 4
  const joint = Math.min(12, rootX - 3)
  const bottom = Math.min(tip + 13, rootY - 3)
  const elbow = joint - 5
  const bend = tip + 6
  const mid = Math.round((rootY + bottom) / 2)
  const elbowX = Math.floor((rootX + joint) / 2)
  stroke(rootX, rootY, elbowX, mid + 1, 0, 5)
  stroke(elbowX, mid + 1, elbowX, mid, 0, 5)
  stroke(elbowX, mid, joint - 1, mid - 1, 0, 5)
  stroke(joint - 1, mid - 1, joint, bottom - 1, 0, 5)
  const blade: Point[] = [
    [1, tip],
    [3, tip],
    [joint + 1, tip + 4],
    [joint - 1, bottom - 3],
    [joint + 2, bottom - 2],
    [joint + 2, bottom],
    [elbow, bottom - 1],
    [elbow + 1, bend + 1],
    [2, bend],
    [1, bend - 1],
  ]
  poly(blade, 3)
  poly(
    blade.map(([a, b], n) => [a, b - (n >= 4 && n <= 9 ? 1 : 0)]),
    2,
  )
  box(2, tip + 1, 3, 1, 7)
  flush()
}

export function gait(ink: Ink, fast: boolean, i: number, hop = 0, accent = 0) {
  const { oval, poly, box, dot, flush, stroke } = ink
  const [[hip, h], [x, y], top, tip, lift, back, front, farBack, farFront] = (fast ? run : walk)[i]
  const shoulder = x - 11
  const belly = y + 4
  const brow = y - 9
  const arch = hip + 2
  bolt(ink, hip, h, Math.max(hop + 2, tip + (accent === 1 ? 2 : 0)))

  // Taper the ends so even the crossing paws read as separate feet.
  function paw(ax: number, ay: number, [px, py]: Point, far: boolean) {
    stroke(ax, ay, px, py - 2, 2, far ? 4 : 3)
    box(px - 1, py - 1, 3, 2, far ? 4 : 3)
    if (!far) {
      stroke(ax, ay - 1, px - 1, py - 2, 1, 2)
      box(px - 1, py - 1, 2, 1, 2)
    }
  }
  paw(hip, h + 3, farBack, true)
  paw(shoulder, belly - 1, farFront, true)
  flush()
  paw(shoulder, belly - 1, front, false)
  paw(hip + 1, h + 3, back, false)

  // A single outline joins the arched back, brow, little nose, chin and
  // round haunch. There is deliberately no line around a separate head.
  const contour: Point[] = [
    [hip - 8, h - 2],
    [hip - 6, h - 5],
    [hip - 3, top + 1],
    [hip, top],
    [arch + 3, top],
    [x - 8, brow],
    [x - 4, brow + 1],
    [x - 2, brow + 2],
    [x - 1, brow + 4],
    [x - 1, y - 1],
    [x + 1, y],
    [x, y + 2],
    [x - 2, y + 3],
    [x - 5, y + 5],
    [shoulder, belly + 1],
    [hip + 3, h + 8],
    [hip - 3, h + 8],
    [hip - 6, h + 6],
    [hip - 8, h + 3],
  ]
  poly(contour, 3)
  poly(
    contour.map(([a, b], n) => [a + (n === 0 || n === 18 ? 1 : 0), b - (n >= 12 && n <= 18 ? 2 : 0)]),
    2,
  )
  // Two short, vertical back stripes, with their bases lost in the fur.
  for (const [a, t] of [
    [hip - 2, top + 1],
    [hip + 2, top],
  ]) {
    poly(
      [
        [a, t],
        [a + 2, t],
        [a + 3, t + 5],
        [a + 1, t + 4],
      ],
      5,
    )
  }
  // The crease follows the heel from full extension into the tucked pose.
  const heel = Math.min(hip + 4, Math.max(hip - 4, back[0] + 3))
  const fold = h + 3
  stroke(hip - 1, h + 1, heel, fold, 0, 4)
  stroke(heel, fold, heel, h + 5, 0, 4)
  box(heel - 1, h + 6, 3, 1, 4)
  if (back[1] > h + 8) stroke(heel, h + 5, back[0], back[1] - 2, 1, 2)
  if (front[1] > belly + 1) {
    const [toe, ground] = front
    stroke(shoulder, belly - 1, toe, ground - 2, 1, 2)
    if (fast && toe < shoulder) {
      stroke(shoulder - 2, belly - 1, toe - 2, ground - 2, 0, 4)
      stroke(shoulder + 2, belly, toe + 2, ground - 2, 0, 4)
    }
  }

  // Both ears point backwards. The closer one lies along the spine in
  // the gallop. At a walk the roots stay put and the tips lift.
  function ear(ax: number, ay: number, ex: number, ey: number, far: boolean) {
    if (fast) {
      for (let j = 0; j <= ax - ex; j++) {
        const row = ey + Math.round(((ay - ey) * j) / (ax - ex))
        const height = j === 0 || j === ax - ex ? 2 : 3
        box(ex + j, row, 1, height, j < 3 ? 6 : far ? 3 : 2)
        if (j >= 3) dot(ex + j, row + height - 1, far ? 5 : 4)
        if (j > 2 && j < ax - ex) dot(ex + j, row - 1, far ? 5 : 4)
      }
      return
    }
    const midX = Math.round((ax + ex) / 2),
      midY = Math.round((ay + ey) / 2)
    poly(
      [
        [ex, ey],
        [ex + 3, ey + 1],
        [midX + 2, midY - 1],
        [ax + 1, ay - 1],
        [ax, ay + 1],
        [midX - 2, midY + 2],
        [ex, ey + 2],
      ],
      far ? 5 : 4,
    )
    stroke(ex, ey, midX + 2, midY - 1, 0, 6)
    stroke(midX + 2, midY - 1, ax + 1, ay - 1, 0, far ? 5 : 4)
    stroke(ex + 1, ey + 1, midX, midY, 1, far ? 3 : 2)
    stroke(midX, midY, ax, ay - 1, 1, far ? 3 : 2)
    stroke(ex, ey, ex + 1, ey + 1, 1, 6)
    dot(ex + 2, ey + 2, 6)
  }
  const base = y - 6
  // When the head dips, let the ear tips trail above the back for a beat.
  const tipHeight = fast ? Math.min(top - 2, base - lift - 1) : base - lift - 1
  const root = fast ? Math.min(base, tipHeight + 7) : base
  ear(x - 8, root - 2, x - (fast ? 15 : 10), tipHeight - (fast ? 2 : 1), true)
  ear(x - 11, root, x - (fast ? 19 : 18), tipHeight + (accent === 1 ? 2 : 0), false)

  // Narrow eye and a small red cheek sit low and forward in profile.
  oval(x - 7, y, 2, 2, 10)
  oval(x - 7, y - 1, 1, 1, 9)
  dot(x - 7, y - 2, 12)
  if (hop > 0 || accent === 2) {
    box(x - 5, y - 2, 3, 1, 1)
    dot(x - 5, y - 1, 1)
  } else {
    box(x - 4, y - 4, 2, 4, 6)
    dot(x - 3, y - 3, 13)
    dot(x - 4, y - 1, 5)
  }
  dot(x, y, 6)
  box(x - 2, y + 1, 2, 1, 4)
  flush()
}
