import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avatar } from '../src/trainers'
import { avatars } from '../src/progression'
import { frame } from '../tools/raster'
test('every idle and celebration frame stays within the trainer plate with planted shoes', () => {
  const standing = new Set<string>()
  for (const [i] of avatars.entries()) {
    const tile = frame(96, 128)
    const paint = tile.g.fillRect.bind(tile.g)
    tile.g.fillRect = (x, y, w, h) => {
      assert(x >= 0 && y >= 0 && x + w <= 96 && y + h <= 128 && w > 0 && h > 0)
      paint(x, y, w, h)
    }
    let feet: Buffer | undefined
    for (const cheer of [false, true]) {
      const frames = new Set<string>()
      for (let ms = 0; ms < (cheer ? 2000 : 4800); ms += 100) {
        tile.image.data.fill(0)
        avatar(tile.g, i, ms, cheer)
        const data = tile.image.data
        const shoes = data.subarray(116 * 96 * 4)
        feet ??= Buffer.from(shoes)
        assert.deepEqual(shoes, feet)
        frames.add(data.toString('base64'))
        if (ms === 0 && !cheer) standing.add(data.toString('base64'))
      }
      assert(frames.size >= 4, avatars[i])
    }
  }
  assert.equal(standing.size, avatars.length)
})
