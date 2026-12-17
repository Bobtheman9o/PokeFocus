import { companion, frameKey, renderSprite } from './companions'
import { brush, spark, type Surface } from './drawing'
import type { Pose } from './clips'
export * from './drawing'
const atlas = new Map<string, [number, number, number, string][]>()
export function hero(
  g: Surface,
  x: number,
  y: number,
  pose: Pose,
  tick: number,
  flip = true,
  id?: string,
  silhouette = false,
) {
  const key = frameKey(id, pose, tick, false)
  let strips = atlas.get(key)
  if (!strips) {
    const px = renderSprite(id, pose, tick)
    strips = []
    for (let i = 0; i < px.length;) {
      const n = px[i],
        sx = i % 48,
        row = Math.floor(i / 48)
      let width = 1
      while (sx + width < 48 && px[i + width] === n) width++
      if (n)
        strips.push([
          sx,
          row,
          width,
          '#' +
            [n & 255, (n >> 8) & 255, (n >> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join(''),
        ])
      i += width
    }
    atlas.set(key, strips)
  }
  const { box } = brush(g, x, y)
  for (const [a, b, w, c] of strips) box(flip ? 48 - a - w : a, b, w, 1, silhouette ? '#384763' : c)
}

export function pickupFrame(g: Surface, ms: number, amount: number, first: number, id?: string) {
  if (ms < 990) {
    hero(g, 0, 0, ms < 300 ? 'Landing' : 'Celebrating', ms < 300 ? 340 + ms : ms - 300, false, id)
    return
  }
  const walk = ms >= 2200
  const x = walk
    ? 31 - Math.round(66 * ((ms - 2200) / 900) ** 1.35)
    : 29 + Math.min(2, Math.floor((ms - 990) / 70))
  const key = walk ? Math.floor((ms - 2200) / 82) : Math.min(8, Math.floor((ms - 990) / 130))
  companion(id).carry(g, x, 47, key, walk, amount, first)
  if (ms < 1410) {
    spark(g, 9, 21, 2)
    spark(g, 17, 24, 1)
  }
}
