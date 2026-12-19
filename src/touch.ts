import type { Frame } from './route'
import { friend, level, species } from './collection'
import { clock, starter } from './routines'
import { initial, read, type Session, type Snapshot } from './session'
import { busy } from './rewards'

export type Point = { x: number; y: number }
export type Box = Point & { width: number; height: number }
export type EventKind = 'sample' | 'down' | 'up' | 'cancel' | 'menu'
export type Signal = Point & { kind: EventKind; epoch: number }
export const modes = ['Full', 'Study', 'Ghost'] as const
export const delays = [100, 200, 400, 700]
export const sizes = ['Small', 'Regular', 'Large'] as const
export type Preferences = {
  mode: (typeof modes)[number]
  delay: number
  size: (typeof sizes)[number]
  effects: boolean
  awareness: boolean
  petting: boolean
  dragging: boolean
}
export const preferences: Preferences = {
  mode: 'Full',
  delay: 200,
  size: 'Regular',
  effects: true,
  awareness: true,
  petting: true,
  dragging: true,
}
export function validPreferences(p: Preferences) {
  return (
    !!p &&
    typeof p === 'object' &&
    Object.keys(p).every((k) => Object.hasOwn(preferences, k)) &&
    modes.includes(p.mode) &&
    sizes.includes(p.size) &&
    delays.includes(p.delay) &&
    [p.effects, p.awareness, p.petting, p.dragging].every((b) => typeof b === 'boolean')
  )
}
export const scenes = [
  'Focus',
  'Paused',
  'Complete',
  'Idle',
  'Preparation',
  'Review',
  'Break',
  'Timer',
] as const
export const edges = ['Bottom', 'Right', 'Top', 'Left'] as const
export type Lab = { id: string; edge: number; freeze: boolean; scene: (typeof scenes)[number] }
export function validLab(l: Lab) {
  return (
    !!l &&
    species.some((c) => c.id === l.id) &&
    Number.isInteger(l.edge) &&
    !!edges[l.edge] &&
    typeof l.freeze === 'boolean' &&
    scenes.includes(l.scene)
  )
}
export function sampleSession(s: Session, lab: Lab, now: number): Session {
  const phases = starter.phases
  const idx = Math.max(
    0,
    phases.findIndex((p) => p.kind === (lab.scene === 'Paused' ? 'Focus' : lab.scene)),
  )
  const start = phases.slice(0, idx).reduce((a, p) => a + p.minutes, 0)
  const bank =
    lab.scene === 'Complete'
      ? 1800000
      : lab.scene === 'Idle'
        ? 0
        : (start + phases[idx].minutes * 0.25) * 60000
  return {
    ...initial(s.monitor),
    size: s.size,
    mode: 60,
    routine: lab.scene === 'Timer' ? null : starter,
    visible: true,
    bank: lab.scene === 'Timer' ? 15000 : bank,
    since: ['Idle', 'Paused', 'Complete'].includes(lab.scene) ? null : now,
    scrubbing: lab.scene === 'Complete',
    previewSince: now,
  }
}

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export const inside = (p: Point, r: Box) =>
  p.x >= r.x && p.x < r.x + r.width && p.y >= r.y && p.y < r.y + r.height
export const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y)
export function hit(p: Point, frame: Point & { scale: number }, pixels: Uint32Array, dpi: number) {
  const x = Math.floor((Math.round(p.x * dpi) - frame.x) / frame.scale),
    y = Math.floor((Math.round(p.y * dpi) - frame.y) / frame.scale)
  return x >= 0 && y >= 0 && x < 48 && y < 48 && pixels[x + y * 48] >>> 24 !== 0
}
export type Target = Pick<Frame, 'x' | 'y' | 'scale' | 'pose' | 'leftWall' | 'tick' | 'accent'> & {
  dpi: number
}
// Chromium rounds each scaled Windows region outwards. Intersect all
// contributing sprite rows first, then round the horizontal runs inwards.
// Merge repeated runs vertically to keep the native region small.
export function silhouette(f: Target, pixels: Uint32Array, outer: Box): Box[] {
  const { dpi, scale } = f
  const x = f.x - Math.round(outer.x * dpi),
    y = f.y - Math.round(outer.y * dpi)
  const rects: Box[] = []
  let previous = new Map<number, Box>()
  for (
    let j = Math.max(0, Math.ceil(y / dpi));
    j < Math.min(outer.height, Math.floor((y + 48 * scale) / dpi));
    j++
  ) {
    const top = Math.floor((Math.floor(j * dpi) - y) / scale)
    const bottom = Math.floor((Math.ceil((j + 1) * dpi) - 1 - y) / scale)
    const next = new Map<number, Box>()
    let start = -1
    for (let i = 0; i <= 48; i++) {
      let solid = i < 48
      for (let row = top; solid && row <= bottom; row++) solid = pixels[row * 48 + i] >>> 24 !== 0
      if (solid && start === -1) start = i
      if (!solid && start !== -1) {
        const left = Math.ceil((x + start * scale) / dpi),
          end = Math.floor((x + i * scale) / dpi)
        start = -1
        if (end <= left) continue
        const key = left * 512 + end,
          prior = previous.get(key)
        const r = prior ?? { x: left, y: j, width: end - left, height: 1 }
        if (prior) prior.height++
        else rects.push(r)
        next.set(key, r)
      }
    }
    previous = next
  }
  return rects
}
export function place(p: Point, width: number, height: number, area: Box): Box {
  return {
    x: clamp(Math.round(p.x), area.x, area.x + area.width - width),
    y: clamp(Math.round(p.y), area.y, area.y + area.height - height),
    width,
    height,
  }
}
export function bubbleBox(f: Box, edge: number, w: number, h: number, width: number, height: number) {
  const x = f.x + f.width / 2,
    y = f.y + f.height / 2
  return place(
    {
      x: edge === 1 ? f.x - width - 12 : edge === 3 ? f.x + f.width + 12 : x - width / 2,
      y: edge === 0 ? f.y - height - 12 : edge === 2 ? f.y + f.height + 12 : y - height / 2,
    },
    width,
    height,
    { x: 6, y: 6, width: w - 12, height: h - 12 },
  )
}
export function label(view: Snapshot, now: number) {
  const { session: s } = view,
    t = read(s, now),
    phases = s.routine?.phases,
    phase = phases?.[t.phaseIndex],
    next = phases?.[t.phaseIndex + 1]
  const idle = !t.running && !t.totalElapsed && !view.active
  const who = view.garden.partner ?? view.collection.equipped
  const pet = view.lab ? undefined : friend(view.collection, who)
  const name = pet?.nickname || species.find((c) => c.id === who)?.name || 'Companion'
  const state = t.complete ? 'Complete' : idle ? 'Idle' : !t.running ? 'Paused' : (phase?.kind ?? 'Focus')
  const title = t.complete
    ? 'Session complete'
    : idle
      ? name
      : state + (phases ? ' · ' + (t.phaseIndex + 1) + '/' + phases.length : '')
  const detail = phase && phase.name !== state && !idle && !t.complete ? phase.name : ''
  return {
    state,
    subject: idle ? '' : view.context?.name,
    task: idle || view.planner?.privateTitles ? '' : view.context?.title,
    colour: view.context?.colour,
    title,
    detail,
    clock: clock(t.remaining),
    progress: t.progress,
    lines: idle
      ? ['Friendship Lv. ' + level(pet?.minutes ?? 0), 'Happy to see you!']
      : t.complete
        ? ['Great work!']
        : phases
          ? [...(next ? ['Next: ' + next.name] : []), 'Session left: ' + clock(t.totalRemaining)]
          : [],
  }
}
export function interactive(v: Snapshot, now: number) {
  const t = read(v.session, now)
  return (
    v.settings.touch.mode !== 'Ghost' &&
    v.session.visible &&
    !v.recovery &&
    !v.collection.discovery &&
    !busy(v.garden, now) &&
    !v.garden.demo &&
    !t.leaving &&
    !t.returned
  )
}
export function consequence(s: Session, ending: boolean) {
  if (s.mode) return 'Change this practice session? No study time is saved.'
  if (ending)
    return 'Study time and XP stay. Ending now gives no study berries, friendship or egg progress.'
  return (
    'Restart this ' +
    (s.routine ? 'phase' : 'timer') +
    ' and pause? Study time stays. Only the final attempt counts for session rewards.'
  )
}
export type Quick = 'pause' | 'start' | 'reset' | 'end' | 'visibility' | 'open' | 'garden' | 'close'
export function menuItems(v: Snapshot, now: number): Quick[] {
  if (!interactive(v, now)) return []
  const t = read(v.session, now),
    active = !t.complete && (t.running || v.active || t.totalElapsed > 0)
  const items: Quick[] = []
  if (active) items.push(t.running ? 'pause' : 'start')
  if (active && t.elapsed > 0) items.push('reset')
  items.push('open')
  if (!v.session.mode || v.lab) items.push('garden')
  items.push('visibility')
  if (active) items.push('end')
  return items
}
export function menuKey(v: Snapshot, now: number) {
  const t = read(v.session, now)
  return [
    v.session.mode,
    v.session.monitor,
    v.session.since,
    v.session.bank,
    v.session.routine?.id,
    t.phaseIndex,
    t.complete,
    v.garden.partner,
    v.settings.touch.mode,
  ].join('/')
}
