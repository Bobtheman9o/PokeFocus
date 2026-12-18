import { clips } from './clips'
import type { Frame } from './route'
import { companion } from './companions'
import { clamp, distance, inside, type Box, type Point, type Preferences, type Signal } from './touch'

export type Mood = 'hello' | 'peek' | 'joy' | 'confused' | 'huff' | 'pet' | 'notice' | 'held' | 'land'
type Motion = { mood: Mood; start: number; duration: number }
export const accents = { wave: 3, pet: 4, huff: 5, held: 6, confused: 7, joy: 8 } as const
// The return uses the same held tiles as the drag, then draws the
// tucked feet from the leap just before the landing reaction.
export const releaseFrames = [
  ['Tail flick', 1],
  ['Tail flick', 2],
  ['Tail flick', 3],
  ['Tail flick', 4],
  ['Tail flick', 5],
  ['Jumping', 2],
  ['Jumping', 3],
  ['Jumping', 4],
] as const
export const releaseMs = 440
export class Gestures {
  cursor?: Point
  private down?: Point & { offset: Point }
  private drag?: Point
  private fall?: Point & { start: number }
  private velocity = 0
  private motion?: Motion
  private lastClick = -Infinity
  private clicks = 0
  private variant = false
  private pending = 0
  private nextPet = 0
  private nextLook = 0
  private stroke?: { x: number; local: number; dir: number; count: number; start: number }
  private entered?: number
  private lastHit = -Infinity
  bubble = false
  private play(mood: Mood, start: number, duration: number) {
    this.motion = { mood, start, duration }
  }
  cancel(now: number) {
    if (this.drag) this.fall = { ...this.drag, start: now }
    this.down = this.drag = undefined
    this.pending = 0
    this.entered = undefined
    this.bubble = false
    this.stroke = undefined
    this.cursor = undefined
  }
  get holding() {
    return !!this.down
  }
  get dragging() {
    return !!this.drag
  }
  get falling() {
    return !!this.fall
  }
  current(now: number) {
    if (this.drag) return { mood: 'held' as const, start: 0, duration: Infinity }
    if (this.pending && now >= this.pending) {
      this.variant = !this.variant
      this.play(this.variant ? 'hello' : 'peek', this.pending, 780)
      this.pending = 0
    }
    if (this.motion && now - this.motion.start >= this.motion.duration) this.motion = undefined
    return this.motion
  }
  input(
    s: Signal,
    now: number,
    over: boolean,
    f: Box,
    bubble: Box | undefined,
    p: Preferences,
    reduced: boolean,
    allow: boolean,
  ) {
    const { x, y, kind } = s
    if (kind === 'cancel' || kind === 'menu' || p.mode === 'Ghost') {
      this.cancel(now)
      return
    }
    this.cursor = { x, y }
    const full = p.mode === 'Full' && !reduced
    if (kind === 'down') {
      if (!over || this.fall) return
      this.down = { x, y, offset: { x: x - f.x, y: y - f.y } }
      this.stroke = undefined
      this.entered = undefined
      this.bubble = false
      return
    }
    if (this.down) {
      const dist = distance(s, this.down)
      if ((this.drag || dist >= 6) && allow && full && p.dragging) {
        const dest = { x: x - this.down.offset.x, y: y - this.down.offset.y }
        this.velocity = clamp(this.velocity * 0.66 + (dest.x - (this.drag?.x ?? f.x)) * 0.32, -8, 8)
        this.drag = dest
        this.pending = 0
        this.motion = undefined
        this.clicks = 0
      }
      if (kind === 'up') {
        if (this.drag) {
          this.cancel(now)
          return
        }
        this.down = undefined
        if (dist >= 6 || !allow) return
        if (!full) {
          this.play('notice', now, 290)
          return
        }
        const gap = now - this.lastClick
        this.clicks = gap < 800 ? this.clicks + 1 : 1
        this.lastClick = now
        this.pending = 0
        if (this.motion?.mood === 'huff' && now < this.motion.start + this.motion.duration) return
        if (this.clicks >= 5) this.play('huff', now, 1650)
        else if (this.clicks >= 3) this.play('confused', now, 890)
        else if (this.clicks === 2 && gap <= 290) this.play('joy', now, 960)
        else this.pending = now + 290
      }
      return
    }
    if (this.fall) return
    if (over) {
      this.lastHit = now
      this.entered ??= now
      if (now - this.entered >= p.delay) this.bubble = true
    } else if (this.bubble && bubble && inside(s, bubble)) this.lastHit = now
    else if (now - this.lastHit > (this.bubble ? 560 : 75)) {
      this.entered = undefined
      this.bubble = false
    }
    if (!full || !allow) return
    const active = this.current(now)
    if (this.pending || (active && active.mood !== 'notice' && active.mood !== 'pet')) return
    if (
      !over &&
      p.awareness &&
      !active &&
      now >= this.nextLook &&
      distance(s, { x: f.x + f.width / 2, y: f.y + f.height / 2 }) < f.width * 0.6 + 48
    ) {
      this.play('notice', now, 500)
      this.nextLook = now + 6200
    }
    const local = (x - f.x) / f.width
    if (
      !over ||
      !p.petting ||
      local < 0.15 ||
      local > 0.9 ||
      y > f.y + f.height * 0.72 ||
      now < this.nextPet
    ) {
      this.stroke = undefined
      return
    }
    // A reversal must have travelled in both screen and sprite coordinates.
    const a = this.stroke
    if (!a || now - a.start > 1250) {
      this.stroke = { x, local, dir: 0, count: 0, start: now }
      return
    }
    const dx = x - a.x,
      delta = local - a.local
    if (Math.abs(dx) < Math.max(4, f.width * 0.09) || Math.abs(delta) < 0.09 || dx * delta <= 0) return
    const dir = Math.sign(dx)
    if (a.dir && a.dir !== dir) a.count++
    Object.assign(a, { dir, x, local })
    if (a.count >= 2) {
      if (active?.mood === 'pet') {
        active.duration = Math.min(2600, now - active.start + 1080)
        if (active.duration === 2600) this.nextPet = active.start + 3200
      } else this.play('pet', now, 1380)
      a.count = 0
      a.start = now
      this.nextPet = Math.max(this.nextPet, now + 240)
    }
  }
  // Rejoin a moving destination. No changes are made to the route clock.
  position(base: Frame, now: number, dpi: number, w: number, h: number) {
    const pos = this.drag ?? this.fall
    if (!pos) return base
    const u = this.fall ? clamp((now - this.fall.start) / releaseMs, 0, 1) : 0
    if (u === 1) {
      this.fall = undefined
      this.play('land', now, 250)
      return base
    }
    const [pose, i] = releaseFrames[Math.floor(u * releaseFrames.length)]
    const ease = u * u * (3 - 2 * u)
    const x = clamp(pos.x * dpi, 0, w),
      y = clamp(pos.y * dpi, 0, h)
    return {
      ...base,
      x: Math.round(clamp(x + (base.x - x) * ease - this.velocity * dpi * (1 - u), 0, w)),
      y: Math.round(clamp(y + (base.y - y) * ease - Math.sin(u * Math.PI) * 9 * base.scale, 0, h)),
      pose: this.fall ? pose : ('Tail flick' as const),
      tick: this.fall ? i * clips[pose][1] : now + this.velocity * 24,
      accent: accents.held,
    }
  }
}
export function reaction(
  base: Frame,
  edge: number,
  m: Motion | undefined,
  now: number,
  reduced: boolean,
  id?: string,
) {
  if (!m) return base
  const u = clamp((now - m.start) / m.duration, 0, 0.999)
  const mood = m.mood
  if (mood === 'notice' || reduced) return { ...base, accent: u < 0.55 ? 1 : 2 }
  const accent =
    mood === 'huff'
      ? accents.huff
      : mood === 'pet'
        ? accents.pet
        : mood === 'confused'
          ? accents.confused
          : mood === 'joy'
            ? accents.joy
            : accents.wave
  let pose: Frame['pose'] =
    mood === 'peek'
      ? 'Looking'
      : mood === 'joy'
        ? 'Idle'
        : mood === 'huff'
          ? 'Sitting'
          : mood === 'land'
            ? 'Landing'
            : mood === 'pet'
              ? 'Tail flick'
              : 'Idle'
  if (edge === 2) pose = mood === 'peek' ? 'Hanging' : 'Looking down'
  else if (edge === 1 || edge === 3) pose = 'Grabbing'
  const step = Math.min(7, Math.floor(u * 8))
  const i = mood === 'land' && edge === 0 ? 4 + Math.floor(u * 4) : step
  return {
    ...base,
    pose,
    leftWall: edge === 3,
    accent: mood === 'land' ? 2 : accent,
    tick: i * companion(id).timing[pose][1],
  }
}
