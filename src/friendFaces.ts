import { at, eye, smile, type Motion } from './friendPixels'

// Faces are in three-quarter view. The far eye foreshortens toward the
// outside edge of the cheek, with a bright single-pixel catchlight.
export function turtle(m: Motion, x: number, y: number) {
  const { oval, box, dot, flush } = at(m.pen, x, y)
  oval(0, 0, 11, 10, 2)
  oval(0, -1, 11, 9, 3)
  oval(1, -2, 10, 8, 4)
  oval(2, -3, 9, 7, 5)
  oval(1, 4, 11, 5, 3)
  oval(2, 3, 10, 5, 4)
  oval(4, 3, 8, 4, 5)
  box(-3, -8, 6, 1, 6)
  box(-5, -7, 3, 1, 6)
  eye(m, x - 3, y, 2, 4)
  eye(m, x + 9, y, 1, 3)
  dot(3, 3, 2)
  dot(6, 3, 2)
  box(-8, 3, 3, 1, 5)
  if (m.happy || m.yawn) smile(m, x + 4, y + 6, 5)
  else {
    box(-2, 5, 2, 1, 1)
    box(0, 6, 8, 1, 1)
    box(8, 5, 2, 1, 1)
    box(1, 7, 6, 1, 9)
    box(3, 7, 4, 1, 10)
  }
  flush()
}
export function lizard(m: Motion, x: number, y: number) {
  const { oval, box, dot, poly, flush } = at(m.pen, x, y)
  oval(-1, 0, 10, 11, 2)
  oval(-1, -1, 10, 10, 3)
  oval(0, -2, 9, 9, 4)
  oval(1, -5, 7, 5, 5)
  oval(-1, -2, 8, 7, 4)
  poly(3, [-10, -2], [7, -4], [12, 3], [12, 6], [5, 11], [-4, 10], [-10, 7])
  oval(3, 4, 9, 5, 4)
  oval(6, 4, 6, 4, 5)
  oval(3, 4, 7, 4, 4)
  box(0, -10, 5, 1, 6)
  box(4, -9, 3, 1, 6)
  eye(m, x - 2, y - 1, 2, 4)
  if (m.eye === 'open') {
    box(-6, -4, 1, 4, 3)
    dot(-5, -5, 3)
    box(7, -3, 1, 4, 1)
    dot(7, -2, 11)
  }
  dot(8, 3, 2)
  dot(11, 3, 2)
  if (m.happy || m.yawn) smile(m, x + 5, y + 6, 5)
  else {
    box(0, 5, 2, 1, 9)
    box(2, 6, 8, 1, 9)
    dot(10, 5, 9)
    dot(3, 7, 11)
  }
  box(-6, 4, 3, 1, 5)
  flush()
}
export function sprout(m: Motion, x: number, y: number) {
  const { poly, oval, box, dot, line, flush } = at(m.pen, x, y)
  for (const d of [-1, 1]) {
    const h = -13 + (d === -1 ? m.twitch : 0)
    poly(3, [d * 4, -7], [d * 11, h], [d * 12, -1])
    poly(4, [d * 5, -6], [d * 10, h + 1], [d * 11, -2])
    box(d * 9, h + 3, 2, 2, 2)
  }
  oval(0, 1, 13, 10, 2)
  oval(0, 0, 13, 10, 3)
  oval(1, -1, 12, 9, 4)
  oval(2, -3, 10, 7, 5)
  oval(3, 3, 10, 6, 4)
  box(-6, -7, 4, 1, 5)
  poly(3, [-6, -6], [-1, -9], [2, -7], [-2, -4], [-5, -4])
  line(3, -5, 4, -6, 1, 3)
  dot(0, -2, 3)
  dot(1, -3, 3)
  box(-11, 2, 2, 3, 2)
  eye(m, x - 4, y + 1, 3, 4)
  eye(m, x + 10, y + 1, 1, 3)
  if (m.eye === 'open') {
    box(-6, -3, 3, 1, 1)
    dot(-2, -2, 1)
  }
  dot(3, 4, 2)
  dot(6, 4, 2)
  if (m.happy || m.yawn) smile(m, x + 3, y + 7, 5)
  else {
    box(-5, 5, 2, 1, 1)
    box(-3, 6, 11, 1, 1)
    box(8, 5, 3, 1, 1)
    box(-1, 7, 8, 1, 9)
    box(1, 7, 5, 1, 10)
    dot(-2, 7, 11)
    dot(7, 7, 11)
  }
  flush()
}
export function serpent(m: Motion, x: number, y: number) {
  const { oval, poly, line, box, dot, flush } = at(m.pen, x, y)
  oval(-2, -1, 9, 9, 2)
  oval(-1, -2, 9, 8, 3)
  oval(0, -3, 8, 7, 4)
  oval(1, -4, 7, 5, 5)
  poly(4, [-7, -3], [3, -7], [16, -6], [12, 1], [6, 6], [-4, 7])
  poly(5, [3, -6], [16, -6], [11, -4], [3, -3])
  poly(8, [-6, -2], [1, -1], [15, -4], [13, 1], [6, 6], [-2, 9], [-6, 7])
  poly(7, [-6, -3], [3, -1], [15, -4], [12, 1], [6, 5], [-3, 7])
  poly(18, [4, 0], [13, -3], [11, 1], [6, 4])
  oval(-2, -2, 6, 5, 15)
  oval(-1, -2, 5, 5, 16)
  oval(0, -2, 4, 4, 18)
  eye(m, x - 1, y - 2, 3, 4)
  if (m.eye === 'open') {
    line(-5, -6, 1, -6, 0, 1)
    dot(-6, -7, 1)
  }
  box(-2, -9, 4, 1, 6)
  dot(12, -4, 2)
  if (m.happy || m.yawn) smile(m, x + 6, y + 2, 3)
  else {
    line(5, 2, 9, 2, 0, 2)
    dot(4, 1, 2)
    dot(10, 1, 2)
  }
  flush()
}
export function seal(m: Motion, x: number, y: number) {
  const { oval, box, dot, poly, flush } = at(m.pen, x, y)
  const flop = m.twitch + m.beat
  poly(2, [-7, -4], [-16, 2 + flop], [-16, 6 + flop], [-12, 7 + flop], [-6, 5])
  poly(4, [-7, -3], [-15, 2 + flop], [-14, 5 + flop], [-8, 4])
  oval(0, 0, 11, 10, 2)
  oval(0, -1, 11, 9, 3)
  oval(1, -2, 10, 8, 4)
  oval(1, -4, 8, 5, 5)
  oval(1, -1, 8, 7, 4)
  box(-2, -8, 5, 1, 6)
  box(-4, -7, 3, 1, 6)
  eye(m, x - 2, y, 2, 4)
  eye(m, x + 8, y, 1, 3)
  if (m.happy || m.yawn) smile(m, x + 6, y + 6, 4)
  oval(7, 3, 6, 4, 6)
  oval(7, 2, 6, 4, 11)
  box(3, 1, 2, 1, 6)
  box(4, 3, 2, 1, 6)
  box(6, 4, 2, 1, 6)
  if (!m.happy && !m.yawn) {
    box(7, 5, 4, 1, 1)
    dot(6, 4, 1)
  }
  flush()
  oval(12, 0, 3, 3, 9)
  oval(12, -1, 3, 2, 18)
  box(10, -2, 4, 2, 10)
  box(10, -2, 2, 1, 11)
  flush()
}
export function kitten(m: Motion, x: number, y: number) {
  const { oval, box, poly, dot, flush } = at(m.pen, x, y)
  const h = -10 + m.twitch
  poly(3, [-9, 1], [-12, h], [-10, h], [-3, -6], [4, -6], [8, -12], [10, -12], [10, 1])
  poly(5, [-8, 0], [-11, h + 1], [-3, -5], [4, -5], [9, -11], [9, 0])
  oval(0, 0, 11, 9, 3)
  oval(1, -1, 10, 8, 4)
  oval(1, -2, 10, 7, 5)
  oval(4, 3, 8, 4, 5)
  box(-3, -7, 5, 1, 6)
  box(-5, -6, 3, 1, 6)
  if (m.eye === 'open') {
    oval(-2, 1, 3, 4, 11)
    oval(9, 1, 1, 3, 11)
    box(-5, -2, 5, 1, 1)
    dot(0, -1, 1)
    dot(-6, -3, 1)
    oval(-2, 1, 2, 3, 12)
    box(-2, 2, 2, 2, 13)
    box(-2, -1, 2, 2, 11)
    dot(-3, 3, 13)
    box(9, -1, 2, 4, 12)
    dot(10, 0, 11)
    dot(9, 3, 13)
  } else {
    eye(m, x - 2, y + 2)
    eye(m, x + 9, y + 2, 1)
  }
  box(-7, 4, 3, 1, 4)
  smile(m, x + 5, y + 5, 2)
  flush()
}
