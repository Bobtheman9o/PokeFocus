import { celebrateMs, exitMs, read, type Monitor, type Pose, type Session, type Style } from './session'
import { cycle, period } from './clips'

export const cell = 48
export interface Frame {
  x: number
  y: number
  scale: number
  pose: Pose
  tick: number
  progress: number
  leftWall: boolean
  accent: number
}
const travel: Pose[] = ['Walking', 'Climbing', 'Traversing', 'Descending']
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (u: number) => u * u * (3 - 2 * u)

// One quiet gesture at a time, without an RNG or a mutable history. The
// order and varied intervals are reproducible when seeking and resuming.
const gestures: Pose[] = [
  'Looking',
  'Ear twitch',
  'Blinking',
  'Sitting',
  'Tail flick',
  'Washing',
  'Looking',
  'Blinking',
  'Yawning',
  'Ear twitch',
  'Sparks',
  'Tail flick',
  'Sitting',
  'Blinking',
  'Washing',
]
export function resting(ms: number) {
  const n = Math.floor(ms / 6300)
  const local = (ms % 6300) - [800, 3200, 2100, 3900, 1600, 2400, 600][n % 7]
  const act = gestures[n % gestures.length]
  return local >= 0 && local < period(act) ? { pose: act, tick: local } : { pose: 'Idle' as Pose, tick: ms }
}

function locomotion(distance: number, speed: number, edge: number, pixel: number) {
  const pose = edge === 0 && speed / pixel > 28 ? 'Running' : travel[edge]
  // A stride measured in artwork pixels. On very fast demonstration laps
  // cap the cadence so that the eye can still follow the contacts.
  const stride = pose === 'Running' ? 40 : pose === 'Traversing' ? 16 : pose === 'Walking' ? 16 : 20
  const tick = (distance / Math.max(stride * pixel, speed * 0.34)) * period(pose)
  return { distance, pose, tick }
}

// Time and distance are partitioned into equal blocks. A stroll can donate
// some distance to a short burst in the middle, but the block still lands
// on its exact clock position. No random history or integration per frame.
export function pace(
  length: number,
  seconds: number,
  time: number,
  edge: number,
  style: Style = 'Natural',
  pixel = 2,
) {
  const speed = length / seconds
  if (time >= seconds) return locomotion(length, speed, edge, pixel)
  const linear = locomotion(speed * time, speed, edge, pixel)
  const lively = style === 'Energetic'
  if (style === 'Continuous' || length < 45) return linear
  if (seconds < 9 || speed > 48) {
    if (lively && edge === 0 && seconds > 2) {
      const local = (time - seconds * 0.3) % 5
      if (local >= 0 && local < 0.48 && seconds - time > 1)
        return { ...linear, pose: 'Hopping' as Pose, tick: cycle('Hopping', local / 0.48) }
    }
    return linear
  }
  const groups = Math.max(
    1,
    Math.round(Math.min(seconds / (lively ? 13 : 18), length / (lively ? 80 : 110))),
  )
  const span = seconds / groups
  const block = Math.min(groups - 1, Math.floor(time / span))
  const phase = time - block * span
  const width = length / groups
  const burst = lively ? block % 3 !== 2 : block % 4 === 1
  const hop = edge === 0 && lively && block % 3 === 0
  // Symmetric repayment before and after the burst bounds the maximum
  // displacement from the constant-speed path even at higher speeds.
  const bonus = burst ? Math.min(76 - speed * 0.85, width * (lively ? 0.44 : 0.37)) : 0
  const duration = Math.min(0.76, span * 0.1, Math.max(0.43, bonus / (pixel * 50)))
  const flank = (span - duration) / 2
  const stretch = (width - bonus - speed * duration) / 2
  const base = block * width
  if (burst && phase >= flank && phase < flank + duration) {
    const u = (phase - flank) / duration
    const dist = bonus + speed * duration
    const d = base + stretch + dist * u
    const pose = hop ? 'Hopping' : edge === 0 ? 'Running' : travel[edge]
    return { distance: d, pose, tick: cycle(pose, u) }
  }

  const after = burst && phase >= flank + duration
  const segment = burst ? flank : span
  const size = burst ? stretch : width
  const interval = lively ? 5.5 : 7
  const n = Math.max(1, Math.ceil(segment / interval))
  const slice = segment / n
  const local = phase - (after ? flank + duration : 0)
  const j = Math.min(n - 1, Math.floor(local / slice))
  const u = local - j * slice
  // Count actual rests in earlier blocks. A burst can split one interval
  // in two, so a fixed block index would skip gestures or repeat them.
  const earlierBursts = lively ? block - Math.floor(block / 3) : Math.floor((block + 2) / 4)
  const id =
    (block - earlierBursts) * Math.ceil(span / interval) +
    earlierBursts * 2 * Math.ceil(flank / interval) +
    (after ? n : 0) +
    j
  const seed = (id * 7 + edge * 3) % 11
  const rest = Math.min(
    slice * 0.41,
    34 / speed,
    [1.4, 1.95, 1.1, 2.1, 1.65, 1.2, 1.9, 1.45, 1.8, 1.3, 1.75][seed],
  )
  const active = slice - rest
  const stop = active * (0.39 + 0.022 * seed)
  const part = size / n
  const offset = base + (after ? width - stretch : 0) + part * j
  const d = offset + part * clamp((u - Math.min(rest, Math.max(0, u - stop))) / active)
  if (u >= stop && u < stop + rest) {
    const age = u - stop
    const bridge = Math.min(0.21, rest * 0.16)
    if (edge === 0 && (age < bridge || rest - age < bridge)) {
      return {
        distance: d,
        pose: 'Perking up' as Pose,
        tick: cycle('Perking up', Math.min(age, rest - age) / bridge),
      }
    }
    const pose: Pose =
      edge === 0
        ? gestures[id % gestures.length]
        : edge === 2
          ? id % 5 === 1
            ? 'Looking down'
            : 'Hanging'
          : 'Grabbing'
    const fraction = edge === 0 ? (age - bridge) / (rest - 2 * bridge) : age / rest
    return { distance: d, pose, tick: cycle(pose, fraction) }
  }
  return locomotion(d, part / active, edge, pixel)
}

export function geometry(m: Monitor, size: number) {
  const scale = Math.max(1, Math.round(size * m.dpi))
  const w = Math.max(1, Math.floor(m.width * m.dpi) - cell * scale)
  const h = Math.max(1, Math.floor(m.height * m.dpi) - cell * scale)
  return { w, h, scale, perimeter: 2 * (w + h) }
}

// Physical pixels relative to the selected Windows work area. Each corner
// clip bridges two edges. The feet leave the ground before the wall grip.
export function locate(s: Session, monitor: Monitor, now: number): Frame {
  const t = read(s, now)
  const dpi = monitor.dpi
  const { w, h, scale, perimeter } = geometry(monitor, s.size)
  // The garden run-out is part of the timer. Repay its 640 ms on the
  // ground before the first corner. The other three edges need no offset.
  const floorMs = (t.duration * w) / perimeter
  const exit = s.fromGarden && t.phaseIndex === 0 ? Math.min(exitMs, floorMs * 0.75) : 0
  const along =
    t.elapsed < floorMs ? w * clamp((t.elapsed - exit) / (floorMs - exit)) : t.progress * perimeter
  const edge = along < w ? 0 : along < w + h ? 1 : along < 2 * w + h ? 2 : 3
  const length = edge % 2 ? h : w
  const local = along - [0, w, w + h, 2 * w + h][edge]
  const seconds = ((t.duration / 1000) * length) / perimeter
  const time = (local / length) * seconds
  const left = seconds - time
  const step = pace(length / dpi, seconds, time, edge, s.style, scale / dpi)
  let d = step.distance * dpi
  let { pose, tick } = step
  const speed = (perimeter * 1000) / t.duration
  const short = Math.min(w, h) / speed
  const ramp = Math.min(0.42, short * 0.21, (72 * dpi + 8 * scale) / speed)
  const launch = Math.min(0.68, seconds * 0.24, (116 * dpi + 20 * scale) / speed)
  const drop = Math.min(0.42, seconds * 0.24, (48 * dpi + 16 * scale) / speed)
  const rise = Math.min(7 * scale, h * 0.05)
  const buffer = Math.min(h * 0.15, 14 * scale)
  if (edge === 0 && s.style !== 'Continuous') {
    const start = pace(length / dpi, seconds, seconds - launch, edge, s.style, scale / dpi).distance * dpi
    // Let Pikachu fall a little behind during the wind-up on a slow lap.
    // This leaves real horizontal space for the jump even at 25 minutes.
    const reserve = Math.min(start * 0.12, Math.max(0, buffer - (w - start)))
    const u = clamp(1 - left / launch)
    d =
      left < launch
        ? start - reserve + (w - start + reserve) * (0.24 * u + 0.76 * u * u)
        : d - reserve * clamp(1 - (start - d) / (buffer * 2))
  }
  let inward = 0
  if (edge === 0 && left < launch) {
    const u = clamp(1 - left / launch)
    pose = 'Jumping'
    tick = cycle(pose, 0.78 * u)
    inward = rise * ease(clamp((u - 0.35) / 0.65))
  } else if (edge === 1 && time < ramp) {
    const u = time / ramp
    pose = u < 0.54 ? 'Jumping' : 'Grabbing'
    tick = u < 0.54 ? cycle('Jumping', 0.78 + (0.22 * u) / 0.54) : cycle('Grabbing', (u - 0.54) / 0.46)
  } else if ((edge === 1 || edge === 2) && left < ramp) {
    pose = edge === 1 ? 'Ceiling grab' : 'Wall turn'
    tick = cycle(pose, (1 - left / ramp) * 0.48)
  } else if ((edge === 2 || edge === 3) && time < ramp) {
    pose = edge === 2 ? 'Ceiling grab' : 'Wall turn'
    tick = cycle(pose, 0.48 + (time / ramp) * 0.52)
  } else if (edge === 3 && left < drop) {
    const u = clamp(1 - left / drop)
    pose = 'Landing'
    tick = cycle(pose, u * 0.5)
  }
  // Ease a few pixels of the ascent into the leap and reserve a short
  // actual fall for the release, without a position jump at either join.
  // Fast demos need time for the weight transfer. Ease into the top corners
  // with zero speed at contact and match the original velocity at the join.
  if (speed / dpi > 48 && s.style !== 'Continuous') {
    const margin = 2 * ramp * speed
    const approach = (delta: number) => {
      const u = clamp(delta / margin)
      return delta * (2 * u - u * u)
    }
    if (edge > 0 && d < margin) d = approach(d)
    if ((edge === 1 || edge === 2) && length - d < margin) d = length - approach(length - d)
  }
  if (edge === 1) d += rise * (1 - clamp(d / buffer))
  if (edge === 3 && s.style !== 'Continuous') {
    const start = pace(length / dpi, seconds, seconds - drop, edge, s.style, scale / dpi).distance * dpi
    const extra = Math.min(start * 0.15, buffer * 0.65)
    d =
      left < drop
        ? start - extra + (h - start + extra) * Math.pow(clamp(1 - left / drop), 2)
        : d - extra * clamp(1 - (start - d) / (buffer * 2))
  }
  const demo = s.scrubbing || !!s.preview
  if (t.complete) {
    d = h
    const over = demo ? now - s.previewSince : t.elapsed - t.duration
    pose = over < 300 ? 'Landing' : over < celebrateMs ? 'Celebrating' : 'Idle'
    tick = over < 300 ? cycle('Landing', 0.5 + over / 600) : over - 300
  } else if (!t.elapsed && !t.running) {
    ;({ pose, tick } = resting(now))
  }
  if (demo) tick = now - s.previewSince
  if (s.preview) pose = s.preview
  const x = [d, w, w - d, 0][edge]
  const y = [h - inward, h - d, 0, d][edge]
  // Blinks and ear twitches can happen between footfalls during slow laps.
  const accent =
    demo || !travel.includes(pose)
      ? 0
      : t.elapsed % 7037 < 135
        ? 2
        : t.elapsed % (s.style === 'Energetic' ? 2310 : 4950) < 265
          ? 1
          : 0
  return {
    x: Math.round(x),
    y: edge === 3 && !t.complete ? Math.min(h - 1, Math.round(y)) : Math.round(y),
    scale,
    pose,
    tick,
    progress: t.progress,
    leftWall: edge === 3 && pose === 'Grabbing',
    accent,
  }
}
