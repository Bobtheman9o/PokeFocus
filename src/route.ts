import { read, type Monitor, type Pose, type Session } from './session'

export const cell = 48
export interface Frame {
  x: number
  y: number
  scale: number
  pose: Pose
  tick: number
  progress: number
  leftWall: boolean
}
const travel: Pose[] = ['Running', 'Climbing', 'Traversing', 'Descending']
const ease = (u: number) => u * u * (3 - 2 * u)

// Split slow edges into complete beats. Each beat ends exactly on schedule.
// The first and last beat touch the corners without a long rest in mid-jump.
export function pace(length: number, seconds: number, time: number, edge: number) {
  const speed = length / seconds
  const linear = { distance: time * speed, pose: travel[edge] }
  if (seconds < 6 || speed > 48 || length < 45) return linear
  const count = Math.max(2, Math.ceil(Math.max(seconds / 11, length / 50)))
  const period = seconds / count
  const i = Math.min(count - 1, Math.floor(time / period))
  const phase = time - i * period
  const stride = length / count
  const active = Math.min(period * 0.78, Math.max(0.44, stride / 70))
  const delay =
    i === 0 ? 0 : i === count - 1 ? period - active : (period - active) * [0.32, 0.68, 0.44, 0.55][i % 4]
  const u = Math.min(1, Math.max(0, (phase - delay) / active))
  let pose = travel[edge]
  if (u === 0 || u === 1) {
    if (edge === 0) {
      const idle = phase < delay ? phase + period - delay : phase - delay - active
      pose = idle % 4 < 0.16 ? 'Blinking' : idle % 6 < 1.6 ? 'Looking' : idle % 6 < 3.6 ? 'Idle' : 'Sitting'
    } else pose = edge === 2 ? 'Hanging' : 'Grabbing'
  }
  return { distance: (i + ease(u)) * stride, pose }
}

// Work-area coordinates in physical pixels. No negative desktop origins here:
// Electron places the overlay window at the selected display's workArea origin.
export function locate(s: Session, monitor: Monitor, now: number): Frame {
  const t = read(s, now)
  const dpi = monitor.dpi
  const scale = Math.max(1, Math.round(s.size * dpi))
  const w = Math.max(1, Math.floor(monitor.width * dpi) - cell * scale)
  const h = Math.max(1, Math.floor(monitor.height * dpi) - cell * scale)
  const perimeter = 2 * (w + h)
  const along = t.progress * perimeter
  const edge = along < w ? 0 : along < w + h ? 1 : along < 2 * w + h ? 2 : 3
  const length = edge % 2 ? h : w
  const local = along - [0, w, w + h, 2 * w + h][edge]
  const seconds = ((t.duration / 1000) * length) / perimeter
  const time = (local / length) * seconds
  const step = pace(length / dpi, seconds, time, edge)
  let d = step.distance * dpi
  let pose = step.pose
  const transition = Math.min(seconds * 0.2, 0.36)
  const left = seconds - time
  const demo = s.scrubbing || !!s.preview
  let tick = demo ? now - s.previewSince : t.elapsed
  const jumpTime = Math.min(transition, (seconds * 160 * dpi) / length)
  const landTime = Math.min(transition, (seconds * 48 * dpi) / length)
  if (edge === 0 && left < jumpTime) {
    pose = 'Jumping'
    tick = ((jumpTime - left) / jumpTime) * 400
  } else if (edge === 3 && left < landTime) {
    pose = 'Landing'
    tick = ((landTime - left) / landTime) * 120
  } else if ((edge === 1 || edge === 3) && time < transition * 0.6) {
    pose = 'Grabbing'
  } else if (edge === 2 && time < transition * 0.5) {
    pose = 'Hanging'
  }
  if (t.complete) {
    d = h
    tick = demo ? now - s.previewSince : t.elapsed - t.duration
    pose = tick < 280 ? 'Landing' : tick < 2800 ? 'Celebrating' : 'Idle'
    if (pose === 'Landing') tick += 120
  } else if (!t.elapsed && !t.running) {
    pose = 'Idle'
    tick = now
  }
  const x = [d, w, w - d, 0][edge]
  let y = [h, h - d, 0, d][edge]
  if (pose === 'Jumping') y -= Math.sin((Math.PI * tick) / 400) * Math.min(8 * scale, h)
  if (demo) tick = now - s.previewSince
  if (s.preview) pose = s.preview
  else if ((pose === 'Idle' && tick % 3700 < 150) || pose === 'Blinking') {
    pose = 'Blinking'
    tick %= 150
  }
  return {
    x: Math.round(x),
    y: Math.round(y),
    scale,
    pose,
    tick,
    progress: t.progress,
    leftWall: edge === 3 && pose === 'Grabbing',
  }
}
