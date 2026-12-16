import { actions, type Pose } from './clips'
export { actions, type Pose }
export const modes = [0, 10, 30, 60] as const
export const styles = ['Continuous', 'Natural', 'Energetic'] as const
export type Style = (typeof styles)[number]
export const exitMs = 640
export const celebrateMs = 2100
export type Mode = (typeof modes)[number]
export interface Monitor {
  id: number
  name: string
  width: number
  height: number
  dpi: number
}
export interface Session {
  style: Style
  fromGarden: boolean
  minutes: number
  mode: Mode
  bank: number
  since: number | null
  size: number
  monitor: number
  visible: boolean
  preview: Pose | null
  previewSince: number
  scrubbing: boolean
}
export interface Snapshot {
  session: Session
  monitors: Monitor[]
}
export type Command =
  | { type: 'style'; value: Style }
  | { type: 'start' | 'pause' | 'reset' | 'end' | 'visibility' | 'minimize' | 'quit' }
  | { type: 'minutes' | 'size' | 'monitor' | 'seek' | 'mode'; value: number }
  | { type: 'preview'; value: Pose | null }

export function initial(monitor: number): Session {
  return {
    style: 'Natural',
    fromGarden: false,
    minutes: 25,
    mode: 0,
    bank: 0,
    since: null,
    size: 2,
    monitor,
    visible: false,
    preview: null,
    previewSince: 0,
    scrubbing: false,
  }
}

export function read(s: Session, now: number) {
  const duration = (s.mode || s.minutes * 60) * 1000
  const elapsed = s.bank + (s.since === null ? 0 : Math.max(0, now - s.since))
  const complete = elapsed >= duration
  const running = s.since !== null && !complete
  const leaving = s.fromGarden && elapsed < exitMs
  const returned = !s.scrubbing && elapsed >= duration + celebrateMs
  return {
    duration,
    elapsed,
    complete,
    running,
    leaving,
    returned,
    progress: Math.min(1, elapsed / duration),
    remaining: Math.ceil(Math.max(0, duration - elapsed) / 1000),
  }
}

export function update(s: Session, c: Command, now: number, monitors: Monitor[]): Session {
  if (!c || typeof c !== 'object') return s
  const t = read(s, now)
  const reset = { ...s, since: null, bank: 0, preview: null, scrubbing: false, fromGarden: false }
  switch (c.type) {
    case 'start':
      return t.running
        ? s
        : {
            ...reset,
            bank: t.complete ? 0 : s.bank,
            since: now,
            fromGarden: t.complete ? t.returned || !s.visible : s.bank > 0 ? s.fromGarden : !s.visible,
            visible: true,
          }
    case 'pause':
      return t.running ? { ...s, bank: t.elapsed, since: null } : s
    case 'end':
      return { ...reset, visible: false }
    case 'reset':
      return { ...reset, visible: s.visible && !s.fromGarden && !t.returned && !s.scrubbing }
    case 'visibility':
      return t.returned ? { ...reset, visible: true } : { ...s, visible: !s.visible }
    case 'style':
      return styles.includes(c.value) && !t.running && (!s.bank || t.complete)
        ? { ...s, style: c.value }
        : s
    case 'size':
      return [1, 2, 3, 4].includes(c.value) ? { ...s, size: c.value } : s
    case 'monitor':
      return monitors.some((m) => m.id === c.value) ? { ...s, monitor: c.value } : s
    case 'mode':
      return !t.running && modes.includes(c.value as Mode)
        ? { ...reset, mode: c.value as Mode, visible: false }
        : s
    case 'minutes':
      return !s.mode &&
        !t.running &&
        (!s.bank || t.complete) &&
        Number.isInteger(c.value) &&
        c.value >= 1 &&
        c.value <= 180
        ? { ...reset, minutes: c.value, visible: s.visible && !t.returned }
        : s
    case 'seek':
      return s.mode && Number.isFinite(c.value)
        ? {
            ...reset,
            bank: t.duration * Math.max(0, Math.min(1, c.value)),
            scrubbing: true,
            visible: true,
            previewSince: now,
          }
        : s
    case 'preview':
      return s.mode && (c.value === null || actions.includes(c.value))
        ? {
            ...reset,
            preview: c.value,
            previewSince: now,
            bank: Math.min(t.elapsed, t.duration),
            since: null,
            scrubbing: true,
            visible: true,
          }
        : s
    default:
      return s
  }
}
