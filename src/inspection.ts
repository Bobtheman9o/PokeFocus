import { actions, type Pose } from './clips'
import { companion, renderSprite } from './companions'
import { bodyPixels } from './pixels'
import { accents, releaseFrames, releaseMs } from './gestures'
import type { Surface } from './drawing'

const moods = {
  Wave: ['Idle', accents.wave, 780],
  Petting: ['Tail flick', accents.pet, 1380],
  Annoyed: ['Sitting', accents.huff, 1650],
  Dragging: ['Tail flick', accents.held, 880],
  Confused: ['Idle', accents.confused, 890],
  'Double click': ['Idle', accents.joy, 960],
  Sleeping: ['Sitting', 2, 1680],
} as const
export const inspectActions = [
  ...actions,
  ...(Object.keys(moods) as (keyof typeof moods)[]),
  'Pickup',
  'Carrying',
  'Garden idle',
  'Falling',
] as const
export type Action = (typeof inspectActions)[number]
// Rows in the frozen 5B atlas. Each cell has 8 spare pixels per side
// for the 64-wide basket stage.
export const originalActions: Action[] = [
  ...actions,
  'Wave',
  'Petting',
  'Annoyed',
  'Dragging',
  'Confused',
  'Double click',
  'Pickup',
  'Carrying',
]
export function timing(id: string, act: Action): readonly [number, number] {
  if (act === 'Pickup') return [9, 130]
  if (act === 'Carrying') return [8, 82]
  if (act === 'Garden idle') return [64, 130]
  if (act === 'Falling') return [releaseFrames.length, releaseMs / releaseFrames.length]
  if (act in moods) return [8, moods[act as keyof typeof moods][2] / 8]
  return companion(id).timing[act as Pose]
}
function basketFrame(id: string, i: number, walk: boolean) {
  const rgba = new Uint32Array(64 * 48)
  const g: Surface = {
    fillStyle: '',
    fillRect(x, y, w, h) {
      const c = String(this.fillStyle)
      const value =
        c === 'white'
          ? 0xffffffff
          : parseInt(c.slice(5, 7) + c.slice(3, 5) + c.slice(1, 3), 16) | 0xff000000
      for (let j = Math.max(0, y); j < Math.min(48, y + h); j++)
        rgba.fill(value, j * 64 + Math.max(0, x), j * 64 + Math.min(64, x + w))
    },
  }
  companion(id).carry(g, 31, 47, i, walk, 5, 0)
  return rgba
}
export function inspectFrame(id: string, act: Action, i: number) {
  const c = companion(id)
  if (act === 'Pickup' || act === 'Carrying') {
    const rgba = basketFrame(id, i, act === 'Carrying')
    return { rgba, mask: new Uint32Array(rgba.length), width: 64 }
  }
  const [pose, accent] =
    act in moods
      ? moods[act as keyof typeof moods]
      : act === 'Falling'
        ? [releaseFrames[i][0], accents.held]
        : [act as Pose, 0]
  const clip =
    act === 'Garden idle'
      ? c.gardenIdle(i * 130)
      : { pose, tick: c.timing[pose][1] * (act === 'Falling' ? releaseFrames[i][1] : i) }
  const rgba = renderSprite(id, clip.pose, clip.tick, false, accent)
  return { rgba, mask: bodyPixels(rgba), width: 48 }
}

// Report actual edge intersections. Empty space and mid-air frames stay clear.
export function contacts(rgba: Uint32Array, w: number) {
  const points: number[] = []
  for (let j = 0; j < rgba.length; j++)
    if (rgba[j] && (j < w || j >= w * 47 || j % w === 0 || j % w === w - 1)) points.push(j)
  return points
}
