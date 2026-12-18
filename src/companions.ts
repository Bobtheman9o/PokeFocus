import { bodyPixels } from './pixels'
import { actions, clips, type Pose } from './clips'
import { species, type Species, starterId } from './collection'
import { sprite } from './pikachu'
import { dewbun, carryDewbun } from './dewbun'
import { carrying } from './pikaCarry'
import { resting } from './route'
import { friendFrame, friendCarry } from './friendArt'
import type { FriendId } from './friendPixels'

export type Movement = 'runner' | 'climber' | 'flyer' | 'floater' | 'jumper' | 'crawler'
export type Timing = Record<Pose, readonly [number, number]>
// The same frame interface can read from a future imported RGBA sheet.
// All frames have a 48 × 48 transparent stage with a shared floor.
type Art = {
  movement: Movement[]
  poses: readonly Pose[]
  timing: Timing
  frame: (pose: Pose, index: number, left: boolean, accent: number) => Uint32Array
  carry: typeof carrying
  portrait: Pose
  gardenIdle: typeof resting
  rewards: { level: number; title: string; icon: string }[]
}
export type Companion = Species & Art
// An asset decoder can supply packed RGBA tiles in pose order. No paths,
// image decoding privileges or file picker are needed by the timer.
export function sheetFrames(
  tiles: Uint32Array,
  first: Partial<Record<Pose, number>>,
  timing: Timing,
): Art['frame'] {
  const area = 48 * 48
  if (!tiles.length || tiles.length % area || first.Idle === undefined)
    throw Error('Missing or incomplete 48-pixel frames')
  for (const [pose, index] of Object.entries(first)) {
    if (!Number.isInteger(index) || index < 0 || index + timing[pose as Pose][0] > tiles.length / area)
      throw Error('Invalid frame range')
  }
  return (pose, index, flip) => {
    const state = first[pose] === undefined ? 'Idle' : pose
    const start = (first[state]! + (index % timing[state][0])) * area
    const pixels = tiles.subarray(start, start + area)
    if (!flip) return pixels
    return pixels.map((_, i) => pixels[i + 47 - 2 * (i % 48)])
  }
}
function newcomer(
  id: FriendId,
  movement: Movement[],
  idle: number,
  gesture: Pose,
  title: string,
  icon: string,
): Art {
  return {
    movement,
    poses: actions,
    timing: { ...clips, Idle: [8, idle] },
    frame: (pose, i, flip, accent) => friendFrame(id, pose, i, flip, accent),
    carry: (...args) => friendCarry(id, ...args),
    portrait: 'Idle',
    gardenIdle: (ms) => (ms % 8300 < 920 ? { pose: gesture, tick: ms % 8300 } : resting(ms)),
    rewards: [
      { level: 3, title, icon },
      { level: 5, title: 'Best friends', icon: '♥' },
    ],
  }
}
const artwork: Record<string, Art> = {
  squirtle: newcomer('squirtle', ['runner', 'climber'], 245, 'Washing', 'Shell pals', '◆'),
  charmander: newcomer('charmander', ['runner', 'climber'], 155, 'Tail flick', 'Ember pals', '✦'),
  bulbasaur: newcomer('bulbasaur', ['crawler', 'climber'], 285, 'Ear twitch', 'Bud pals', '✿'),
  snivy: newcomer('snivy', ['runner', 'jumper'], 215, 'Tail flick', 'Sprout pals', '❧'),
  popplio: newcomer('popplio', ['jumper', 'crawler'], 190, 'Hopping', 'Bubble pals', '●'),
  mew: newcomer('mew', ['floater', 'flyer'], 170, 'Tail flick', 'Star pals', '★'),
  pikachu: {
    movement: ['runner', 'climber'],
    poses: actions,
    timing: clips,
    frame: (pose, index, left, accent) => sprite(pose, index * clips[pose][1], left, accent),
    portrait: 'Idle',
    carry: carrying,
    gardenIdle: resting,
    rewards: [
      { level: 3, title: 'Spark pals', icon: '✦' },
      { level: 5, title: 'Best friends', icon: '♥' },
    ],
  },
  dewbun: {
    movement: ['jumper', 'climber'],
    poses: actions,
    timing: { ...clips, Idle: [8, 235], Celebrating: [8, 95], Walking: [8, 100], Running: [10, 50] },
    frame: dewbun,
    portrait: 'Ear twitch',
    carry: carryDewbun,
    gardenIdle: (ms) =>
      ms % 8300 < 920
        ? { pose: 'Ear twitch', tick: ms % 8300 }
        : ms % 8300 < 1850
          ? { pose: 'Washing', tick: (ms % 8300) - 920 }
          : { pose: 'Idle', tick: ms },
    rewards: [
      { level: 3, title: 'Leaf pals', icon: '✿' },
      { level: 5, title: 'Best friends', icon: '♥' },
    ],
  },
}
export const companions: Companion[] = species.map((s) => {
  if (!artwork[s.id]) throw Error('Missing companion art for ' + s.id)
  return { ...s, ...artwork[s.id] }
})
export const companion = (id = starterId) => companions.find((d) => d.id === id) ?? companions[0]
export function exposure(id: string | undefined, pose: Pose, ms: number) {
  const [length, step] = companion(id).timing[pose]
  return Math.floor(Math.max(0, ms) / step) % length
}
export function frameKey(id: string | undefined, pose: Pose, ms: number, left = false, accent = 0) {
  return [id ?? starterId, pose, exposure(id, pose, ms), +left, accent].join(':')
}
export function renderSprite(id: string | undefined, pose: Pose, ms: number, left = false, accent = 0) {
  const key = frameKey(id, pose, ms, left, accent)
  let rgba = tiles.get(key)
  if (!rgba) {
    rgba = companion(id).frame(pose, exposure(id, pose, ms), left, accent)
    if (tiles.size >= 256) tiles.delete(tiles.keys().next().value!)
    tiles.set(key, rgba)
  }
  return rgba
}
const tiles = new Map<string, Uint32Array>()
export function hitSprite(...args: Parameters<typeof renderSprite>) {
  return bodyPixels(renderSprite(...args))
}
const atlas = new Map<string, ImageData>()
export function paint(
  ctx: CanvasRenderingContext2D,
  id: string | undefined,
  pose: Pose,
  tick: number,
  left = false,
  accent = 0,
) {
  const key = frameKey(id, pose, tick, left, accent)
  let image = atlas.get(key)
  if (!image) {
    image = ctx.createImageData(48, 48)
    new Uint32Array(image.data.buffer).set(renderSprite(id, pose, tick, left, accent))
    atlas.set(key, image)
  }
  ctx.putImageData(image, 0, 0)
}
