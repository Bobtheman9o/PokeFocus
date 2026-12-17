import { brush, basket, type Surface } from './drawing'
// Keys specify the head drop, forepaw contact, lift, stride, ear rake and
// tail lag. Grip positions are anchored to the handle through every step.
const pickup = [
  [0, 0, 0, 0, 0, 0],
  [1, 0, 0, 0, 2, -1],
  [4, 1, 0, 0, 4, -2],
  [6, 2, 0, 0, 6, -3],
  [5, 2, 1, 0, 5, -2],
  [3, 2, 3, 0, 4, 0],
  [0, 2, 5, 0, 2, 2],
  [-1, 2, 6, 0, 1, 3],
  [0, 2, 5, 0, 2, 1],
]
const stride = [
  [1, 2, 4, 2, 4, 1],
  [0, 2, 5, 4, 5, 2],
  [-2, 2, 6, 3, 6, 3],
  [-1, 2, 6, 1, 5, 2],
  [1, 2, 4, -2, 4, 0],
  [0, 2, 5, -4, 5, -2],
  [-2, 2, 6, -3, 6, -3],
  [-1, 2, 5, -1, 5, -2],
]
const ink = '#382430',
  yellow = '#ffdf32',
  gold = '#ffb52e',
  amber = '#df8125'
export function carrying(
  g: Surface,
  x: number,
  floor: number,
  key: number,
  walk: boolean,
  count: number,
  first: number,
) {
  const [drop, reach, lift, step, rake, tail] = walk ? stride[key % 8] : pickup[key]
  const { box, line, oval } = brush(g, x, floor)
  const crouch = Math.max(0, drop)
  const face = -29 + Math.min(drop, 4)
  const lean = walk ? -4 : -1 - Math.floor(crouch / 2)
  const bx = walk ? -15 : -17 + Math.min(lift, 2)
  const sway = walk ? [0, 1, 1, 1, 0, -1, -1, -1][key % 8] : 0
  const by = -lift
  const hand = by - 17
  // Forked tail behind the rump.
  for (const [r, c] of [
    [1, ink],
    [0, yellow],
  ] as const) {
    line(8, -10, 17, -15 + tail, 1 + r, r ? ink : '#984329')
    line(17, -15 + tail, 14, -20 + tail, 2 + r, c)
    line(14, -20 + tail, 22, -23 + tail, 2 + r, c)
    line(22, -23 + tail, 20, -28 + tail, 2 + r, c)
    line(20, -28 + tail, 28, -32 + tail, 3 + r, c)
  }
  box(24, -32 + tail, 5, 1, '#fff476')
  for (const d of [-1, 1]) {
    const toe = d * (6 + step),
      up = walk && d * step < 0 ? 3 : 0
    oval(toe, -3 - up, 5, 3, ink)
    oval(toe, -3 - up, 4, 2, d === 1 ? gold : yellow)
  }
  oval(2, -14, 12, 11, ink)
  oval(2, -14, 11, 10, gold)
  oval(0, -15, 10, 9, yellow)
  for (const side of [-1, 1]) {
    const ax = lean + side * 6,
      ex = lean + side * 13 + rake,
      ey = Math.max(-43, face - 14 + Math.floor(rake / 2) + side)
    line(ax, face - 4, ex, ey, 3, ink)
    line(ax, face - 4, ex, ey, 2, yellow)
    line(ex, ey, ex - side * 2, ey + 3, 2, ink)
  }
  oval(lean, face, 13, 9, ink)
  oval(lean, face, 12, 8, gold)
  oval(lean - 1, face - 1, 11, 7, yellow)
  box(lean - 5, face - 7, 6, 1, '#fff477')
  for (const side of [-1, 1]) {
    const a = lean + side * 5 - 2,
      b = face + (reach === 1 ? 1 : 0)
    if (key === 7 && !walk) box(a - 1, b, 3, 1, ink)
    else {
      oval(a, b, 1, 2, ink)
      box(a - 1, b - 1, 1, 1, 'white')
    }
    oval(lean + side * 9 - 1, face + 3, 2, 2, '#bf2932')
    oval(lean + side * 9 - 1, face + 2, 1, 1, '#ff5444')
  }
  box(lean - 3, face + 2, 2, 1, ink)
  box(lean - 4, face + 4, 4, 1, '#933532')
  if (lift >= 4) box(lean - 3, face + 5, 2, 1, '#ef5255')
  for (const d of [-1, 1]) {
    const a = reach === 0 ? d * 6 : reach === 1 ? d * 5 - 9 : bx - sway + d * 4
    const b = reach === 0 ? -14 : hand
    const u = d < 0 ? -8 : 5
    const elbow = reach === 0 ? u : d < 0 ? -13 : -4
    for (const [r, c] of [
      [3, ink],
      [2, gold],
      [1, yellow],
    ] as const) {
      const dy = r === 1 ? -1 : 0
      line(u, -14 + dy, elbow, -14 + dy, r, c)
      line(elbow, -14 + dy, a, b + dy, r, c)
    }
    if (d < 0) basket(g, x + bx, floor + by, count, first, sway)
    oval(a, b, 3, 2, ink)
    oval(a, b, 2, 2, yellow)
    box(a - 1, b + 1, 3, 1, gold)
    box(a - 1, b - 2, 2, 1, '#fff797')
  }
}
