import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'
import { sprite } from '../src/pikachu'
import { actions } from '../src/session'
const scale = 3
const sheet = new PNG({ width: 8 * 49 * scale, height: actions.length * 49 * scale })
for (const [row, pose] of actions.entries())
  for (let col = 0; col < 8; col++) {
    const interval =
      pose === 'Running'
        ? 70
        : ['Jumping', 'Landing', 'Climbing', 'Descending', 'Traversing', 'Celebrating'].includes(pose)
          ? 95
          : 145
    const pixels = sprite(pose, col * interval)
    for (let y = 0; y < 49 * scale; y++)
      for (let x = 0; x < 49 * scale; x++) {
        const i = Math.floor(x / scale),
          j = Math.floor(y / scale)
        sheet.data.writeUInt32LE(
          (i === 48 || j === 48 ? 0xffefe9e2 : pixels[j * 48 + i] || 0xffc7e6a3) >>> 0,
          ((row * 49 * scale + y) * sheet.width + col * 49 * scale + x) * 4,
        )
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
