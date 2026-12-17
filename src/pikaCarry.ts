import { brush, basket, type Surface } from './drawing'

// The basket rests at x − 17 in both windows. Pikachu steps in behind it,
// tucks both elbows in, then rises with a paw around each bend in the handle.
const pickup = [
  // body x, head height, lift, stride, ear rake, tail follow
  [-2, 28, 0, 0, 0, 0],
  [-3, 27, 0, 2, 2, 1],
  [-8, 26, 0, 0, 4, 2],
  [-11, 26, 0, 0, 6, 3],
  [-11, 27, 1, 0, 5, 3],
  [-11, 29, 3, 0, 3, 1],
  [-11, 31, 5, 0, 2, 0],
  [-11, 32, 6, 0, 1, -2],
  [-11, 31, 5, 0, 2, -1],
]
const stride = [
  [30, 4, 2, 4, 1],
  [31, 5, 4, 4, 0],
  [32, 6, 3, 3, -2],
  [31, 5, 1, 3, -1],
  [30, 4, -2, 4, 1],
  [31, 5, -4, 4, 2],
  [32, 6, -3, 3, 1],
  [31, 5, -1, 3, 0],
]
const ink = '#382430',
  yellow = '#ffdf32',
  gold = '#ffb52e',
  amber = '#db7829',
  light = '#fff57c'
// Each pair gives the outer bounds of one row, top to bottom.
const bolt = [
  [32, 34],
  [30, 34],
  [28, 34],
  [26, 33],
  [24, 33],
  [22, 33],
  [20, 33],
  [18, 33],
  [18, 33],
  [19, 31],
  [19, 29],
  [20, 27],
  [20, 25],
  [18, 23],
  [16, 23],
  [14, 24],
  [13, 24],
  [14, 22],
  [14, 20],
  [15, 18],
  [15, 17],
]

export function carrying(
  g: Surface,
  x: number,
  floor: number,
  key: number,
  walk: boolean,
  count: number,
  first: number,
) {
  const [offset, height, lift, step, rake, tail] = walk ? [-11, ...stride[key % 8]] : pickup[key]
  const { box, oval, line } = brush(g, x + offset, floor)
  const sway = walk ? [0, 1, 1, 1, 0, -1, -1, -1][key % 8] : 0
  const bx = -17 - offset,
    face = -height,
    lean = walk || key >= 2 ? -3 : -1
  const grip = walk || key >= 3
  const tucked = !walk && key < 2
  // Sharp lightning silhouette and chestnut root.
  line(9, -9, 18, -13 + tail, 2, ink)
  line(9, -9, 18, -13 + tail, 1, '#984329')
  for (const [j, [l, r]] of bolt.entries()) {
    const y = -35 + tail + j
    box(l - 1, y - 1, r - l + 3, 3, ink)
  }
  for (const [j, [l, r]] of bolt.entries()) {
    const y = -35 + tail + j
    box(l, y, r - l + 1, 1, gold)
    if (j < 12) box(l, y, r - l, 1, yellow)
    if (j < 8) box(l, y, 2, 1, light)
    if (j >= 14 && j < 17) box(l + 1, y, r - l - 2, 1, yellow)
  }
  for (const d of [-1, 1]) {
    const toe = d * 8 + step * d,
      up = walk && d * step < 0 ? 2 : 0
    oval(toe, -3 - up, 5, 3, ink)
    oval(toe, -3 - up, 4, 2, d === 1 ? gold : yellow)
    box(toe - 3, -4 - up, 4, 1, d === 1 ? yellow : light)
    box(toe - 2, -2 - up, 1, 1, amber)
  }
  // Draw the cheeks and belly as one uninterrupted silhouette.
  for (const d of [-1, 1]) {
    const ax = lean + d * 6,
      ex = lean + d * 12 + rake,
      ey = Math.max(-44, face - 14 + Math.floor(rake / 2) + d)
    line(ax, face - 4, ex, ey, 3, ink)
    line(ax, face - 4, ex, ey, 2, gold)
    line(ax, face - 5, ex, ey, 1, yellow)
    line(ex, ey, ex - d * 2, ey + 3, 2, ink)
  }
  for (const [w, c] of [
    [1, ink],
    [0, gold],
  ] as const) {
    oval(1, -13, 13 + w, 10 + w, c)
    oval(0, face + 11, 11 + w, 9 + w, c)
    oval(lean, face, 13 + w, 9 + w, c)
  }
  oval(-1, -14, 12, 9, yellow)
  oval(-1, face + 10, 10, 9, yellow)
  oval(lean - 1, face - 1, 12, 8, yellow)
  box(lean - 6, face - 8, 6, 1, light)
  box(lean - 8, face - 7, 3, 1, light)
  for (const d of [-1, 1]) {
    const a = lean + d * 5 - 2,
      b = face + (!walk && key < 4 ? 1 : 0)
    if (key === 7 && !walk) {
      box(a - 1, b - 1, 3, 1, ink)
      box(a - 2, b, 1, 1, ink)
      box(a + 2, b, 1, 1, ink)
    } else {
      oval(a, b, 1, 2, ink)
      box(a, b - 1, 1, 1, 'white')
    }
    const cheek = lean + d * 10 - 1
    oval(cheek, face + 3, 2, 2, '#bf2932')
    oval(cheek, face + 2, 2, 1, '#ed3931')
    box(cheek - 1, face + 1, 2, 1, '#ff8362')
  }
  box(lean - 3, face + 2, 2, 1, ink)
  box(lean - 4, face + 4, 2, 1, '#782535')
  box(lean - 1, face + 4, 2, 1, '#782535')
  if (lift >= 3) {
    box(lean - 4, face + 4, 5, 2, '#782535')
    box(lean - 3, face + 5, 3, 2, '#f35252')
  }
  // The arms stay behind the wicker. Only the little curled toes overlap it.
  const pawY = grip ? -16 - lift : tucked ? -13 : -15
  const pawX = (d: number) => (grip ? bx - sway + 6 * d : tucked ? d * 6 : d * 7 - 4)
  for (const d of [-1, 1]) {
    const a = pawX(d),
      u = tucked ? d * 8 : a + d * 3
    const v = pawY + 3
    line(u, v, a, pawY, 3, d < 0 ? ink : amber)
    line(u, v, a, pawY, 2, gold)
    line(u, v - 1, a, pawY - 1, 1, yellow)
  }
  basket(g, x - 17, floor - lift, count, first, sway)
  for (const d of [-1, 1]) {
    const a = pawX(d)
    if (tucked && d < 0) continue
    oval(a, pawY, 3, 3, ink)
    if (d > 0) {
      oval(a + 3, pawY + 2, 2, 2, gold)
      box(a + 2, pawY, 3, 2, yellow)
    }
    oval(a, pawY, 2, 2, gold)
    oval(a, pawY - 1, 2, 1, yellow)
    box(a - 1, pawY, 3, 1, yellow)
    box(a - 1, pawY - 2, 2, 1, light)
    box(a + d, pawY + 1, 1, 1, amber)
  }
}
