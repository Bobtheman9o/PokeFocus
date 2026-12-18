import { caption as letters } from './glyphs'
import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'
import { sprite } from '../src/pikachu'
import { actions, clips } from '../src/clips'

// A readable contact sheet with one column per exposure at desktop 2×.
const gutter = 132,
  tile = 100,
  top = 38
const width = gutter + tile * 10
const sheet = new PNG({ width, height: top + tile * actions.length })
function rect(x: number, y: number, w: number, h: number, c: number) {
  for (let v = y; v < y + h; v++)
    for (let u = x; u < x + w; u++) sheet.data.writeUInt32LE(c >>> 0, (v * width + u) * 4)
}
function caption(text: string, x: number, y: number, color: number) {
  letters(text, (a, b) => rect(x + 2 * a, y + 2 * b, 2, 2, color))
}
rect(0, 0, width, sheet.height, 0xffd9f4ff)
rect(0, 0, width, top, 0xff353046)
caption('PokeFocus 5B 5', 7, 14, 0xffa4dcff)
rect(104, 22, 2, 2, 0xffa4dcff)
for (let i = 0; i < 10; i++) caption(String(i + 1).padStart(2, '0'), gutter + i * tile + 42, 14, 0xffd9f4ff)
for (const [row, pose] of actions.entries()) {
  const y = top + tile * row
  const [n, interval] = clips[pose]
  caption(pose, 12, y + 34, 0xff353046)
  caption(interval + ' ms', 12, y + 55, 0xff456e74)
  rect(0, y + tile - 2, width, 2, 0xffb3d4d7)
  for (let col = 0; col < 10; col++) {
    const x = gutter + col * tile
    rect(x, y, tile - 2, tile - 2, col >= n ? 0xffdcf1e7 : row % 2 ? 0xffc7e6a3 : 0xffd5eec2)
    if (col >= n) continue
    sprite(pose, col * interval).forEach((c, i) => {
      if (c) rect(x + 1 + (i % 48) * 2, y + 1 + Math.floor(i / 48) * 2, 2, 2, c)
    })
  }
}
writeFileSync('art/animation-review.png', PNG.sync.write(sheet))

const icon = new PNG({ width: 96, height: 96 })
const hero = sprite('Idle', 0)
for (let y = 0; y < 96; y++)
  for (let x = 0; x < 96; x++) {
    icon.data.writeUInt32LE(hero[(y >> 1) * 48 + (x >> 1)], (y * 96 + x) * 4)
  }
writeFileSync('art/icon.png', PNG.sync.write(icon))
