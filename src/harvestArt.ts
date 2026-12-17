import { companion, frameKey, renderSprite } from './companions'
import { drawTile, spark, type Surface } from './drawing'
import type { Pose } from './clips'
export * from './drawing'
export function hero(
  g: Surface,
  x: number,
  y: number,
  pose: Pose,
  tick: number,
  flip = true,
  id?: string,
  silhouette = false,
  accent = 0,
) {
  const key = frameKey(id, pose, tick, false, accent)
  drawTile(g, x, y, key, () => renderSprite(id, pose, tick, false, accent), flip, silhouette)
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
