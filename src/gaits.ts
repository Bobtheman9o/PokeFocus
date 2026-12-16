import type { Ink, Point } from './pixels'

// Each row is an exposure drawing in sprite coordinates. Paws are specified
// at the toe. 46 is the ground. During stance a planted paw retreats by
// four pixels per exposure at a gallop and two at a walk.
type Key = [
  hip: Point,
  shoulder: Point,
  head: Point,
  backRise: number,
  tipY: number,
  earLift: number,
  hind: Point,
  fore: Point,
  farHind: Point,
  farFore: Point,
]
// prettier-ignore
const run:Key[]=[
  [[20,35],[30,35],[34,31],3,14,9, [21,46],[30,42],[17,46],[34,43]], // gather
  [[18,35],[31,34],[35,30],2,16,8, [17,46],[34,41],[13,46],[38,41]], // load
  [[16,33],[31,31],[35,26],0,18,6, [13,46],[39,40],[ 9,44],[42,38]], // drive
  [[15,31],[31,30],[35,25],0,19,5, [ 9,44],[43,38],[ 5,40],[38,40]], // takeoff
  [[14,29],[31,30],[35,25],0,16,5, [ 5,39],[44,38],[ 8,37],[39,41]], // suspension
  [[15,29],[31,32],[35,29],1,12,5, [ 7,36],[42,42],[12,37],[38,46]], // reach
  [[16,30],[30,35],[34,33],3, 9,5, [12,38],[39,46],[17,39],[34,46]], // fore contact
  [[17,32],[29,36],[33,34],5, 8,8, [17,40],[35,46],[22,42],[30,46]], // squash
  [[20,32],[29,34],[33,32],5, 9,9, [22,43],[31,46],[25,46],[26,45]], // tuck
  [[21,33],[29,34],[33,30],4,11,10,[25,46],[27,46],[21,46],[29,42]], // recover
]
// prettier-ignore
const walk:Key[]=[
  [[18,34],[28,33],[32,26],2, 9,13,[19,46],[35,46],[11,46],[27,46]],
  [[17,33],[28,32],[32,25],2, 8,13,[17,46],[33,46],[13,44],[28,43]],
  [[17,33],[28,32],[33,25],1, 7,12,[15,46],[31,46],[17,43],[31,42]],
  [[18,34],[28,33],[33,26],1, 7,11,[13,46],[29,46],[20,44],[34,44]],
  [[19,34],[28,33],[32,27],2, 8,11,[11,46],[27,46],[19,46],[35,46]],
  [[19,33],[28,32],[32,26],2, 9,12,[13,44],[28,43],[17,46],[33,46]],
  [[18,33],[28,32],[33,25],1,10,13,[17,43],[31,42],[15,46],[31,46]],
  [[18,34],[28,33],[33,26],1,10,14,[20,44],[34,44],[13,46],[29,46]],
]

export function gait(ink: Ink, fast: boolean, i: number, hop = 0, accent = 0) {
  const { oval, poly, box, dot, flush, stroke } = ink
  const [[hip, h], [chest, b], [x, y], arch, tip, lift, back, front, farBack, farFront] = (
    fast ? run : walk
  )[i]
  // Keep the tip rigid. The little elbows fold as the hips move forward.
  const end = fast ? 1 : 3
  const ty = Math.min(tip + (accent === 1 ? 2 : 0), h - 16)
  const joint = ty + 10
  poly(
    [
      [hip, h + 2],
      [7, h - 1],
      [10, h - 5],
      [4, joint + 3],
      [7, joint],
      [end, ty + 7],
      [end + 1, ty],
      [13, ty + 6],
      [9, joint + 1],
      [15, joint + 2],
      [12, h - 3],
      [hip, h - 2],
    ],
    3,
  )
  poly(
    [
      [end + 1, ty],
      [13, ty + 6],
      [9, joint],
      [end + 1, ty + 6],
    ],
    2,
  )
  poly(
    [
      [end + 1, ty + 1],
      [11, ty + 6],
      [end + 1, ty + 4],
    ],
    7,
  )
  poly(
    [
      [7, h - 1],
      [10, h - 5],
      [13, h - 5],
      [12, h - 3],
      [hip, h - 1],
      [hip, h + 3],
    ],
    5,
  )
  flush()

  function leg(ax: number, ay: number, [px, py]: Point, rear: boolean, far: boolean) {
    const c = 3
    const knee = rear ? Math.max(ax - 2, Math.min(ax + 4, px + 2)) : ax - 1
    stroke(ax, ay, knee, ay + 4, 3, c)
    stroke(knee, ay + 4, px - 1, py - 2, 2, c)
    oval(px, py - 1, 2, 1, c)
    if (far) box(px - 1, py, 3, 1, 4)
    else {
      stroke(knee, ay + 2, px, py - 2, 1, 2)
      box(px, py - 2, 2, 2, 2)
    }
  }
  leg(hip + 1, h + 1, farBack, true, true)
  leg(chest, b + 1, farFront, false, true)
  flush()
  // The back arches from an extended low line to a tucked high curve.
  const top = Math.min(h, b) - 6 - arch
  poly(
    [
      [hip - 6, h - 3],
      [hip - 3, h - 6],
      [hip + 2, top],
      [chest - 4, top],
      [chest + 3, b - 6],
      [chest + 5, b + 3],
      [chest + 1, b + 7],
      [hip + 3, h + 7],
      [hip - 5, h + 5],
    ],
    3,
  )
  oval(hip, h, 7, 7, 3)
  oval(chest, b, 7, 7, 3)
  stroke(chest - 2, b - 2, x - 3, y, 6, 2)
  poly(
    [
      [hip - 5, h - 3],
      [hip - 2, h - 6],
      [hip + 2, top],
      [chest - 3, top],
      [chest + 4, b - 4],
      [chest + 3, b + 4],
      [hip + 2, h + 5],
      [hip - 5, h + 3],
    ],
    2,
  )
  oval(hip, h, 6, 5, 2)
  box(hip + 1, top + 1, 5, 1, 7)
  for (const [a, t] of [
    [hip - 3, h - 6],
    [hip + 2, top],
  ]) {
    poly(
      [
        [a, t],
        [a + 3, t],
        [a + 5, t + 5],
        [a + 3, t + 4],
      ],
      5,
    )
  }
  leg(hip, h + 1, back, true, false)
  leg(chest, b + 1, front, false, false)
  box(front[0] - 1, front[1], 3, 1, 4)
  box(back[0] - 1, back[1], 3, 1, 4)
  oval(hip, h + 2, 5, 4, 2)
  oval(chest, b + 2, 3, 3, 2)
  // Two different ear angles give the side profile depth.
  function ear(ax: number, ay: number, u: number, v: number, far: boolean) {
    for (let n = 0; n < 12; n++) {
      const r = n >= 11 ? 0 : n >= 9 ? 1 : 2
      oval(
        Math.round(ax + ((u - ax) * n) / 11),
        Math.round(ay + ((v - ay) * n) / 11),
        r,
        r,
        n >= 7 ? 6 : far ? 3 : 2,
      )
    }
  }
  ear(x + 2, y - 6, x + (fast ? -7 : 1), y - lift - 9, true)
  ear(x - 4, y - 5, x - (fast ? 17 : 13), y - lift - 5 + (accent === 1 ? 3 : 0), false)
  const rows = [
    [-4, 3],
    [-6, 6],
    [-7, 7],
    [-8, 8],
    [-9, 8],
    [-9, 9],
    [-10, 9],
    [-10, 9],
    [-10, 10],
    [-10, 10],
    [-10, 9],
    [-9, 8],
    [-8, 8],
    [-7, 6],
    [-5, 4],
    [-3, 2],
  ]
  rows.forEach(([a, z], j) => {
    const yy = y + j - 8
    box(x + a, yy, z - a + 1, 1, 3)
    if (j < 14) box(x + a + 1, yy, z - a, 1, 2)
  })
  box(x - 3, y - 7, 6, 1, 7)
  oval(x - 4, y + 2, 3, 3, 10)
  oval(x - 4, y + 1, 3, 2, 9)
  box(x - 6, y, 2, 1, 12)
  if (hop > 0 || accent === 2) {
    box(x + 1, y - 1, 4, 1, 1)
    dot(x + 1, y, 1)
  } else {
    oval(x + 3, y - 2, 2, 2, 6)
    box(x + 2, y - 3, 2, 1, 13)
    dot(x + 2, y - 2, 13)
    dot(x + 4, y - 1, 5)
  }
  box(x + 9, y, 2, 1, 1)
  box(x + 8, y + 1, 2, 1, 1)
  box(x + 4, y + 3, 4, 1, 1)
  dot(x + 3, y + 2, 1)
  if (fast) {
    box(x + 4, y + 4, 3, 2, 11)
    box(x + 5, y + 5, 2, 1, 12)
  }
  flush()
}
