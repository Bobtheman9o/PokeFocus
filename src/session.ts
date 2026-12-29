import type { TrainerState, TrainerCommand } from './progression'
import type { Lab, Preferences } from './touch'
import type { Planner, PlanningCommand, Context } from './planner'
import { actions, type Pose } from './clips'
import type { Settings } from './environment'
import type { BookAction, Collection, PracticeAction } from './collection'
import type { GardenCommand, Scene } from './rewards'
import { demoRoutine, type Library, type Routine } from './routines'
export { actions, type Pose }
export const modes = [0, 10, 30, 40, 60] as const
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
  beforeTest?: boolean
  routine: Routine | null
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
export interface SessionReview {
  run: string
  finished: boolean
  title: string
  plan: string
  phases: string[]
  ms: number
  restarted: boolean
  studyXp: number
  bonusXp: number
  bonusBerries: number
  berries: number
}
export interface Snapshot {
  windows?: import('./windows').WindowsInfo
  review?: SessionReview
  runId?: string
  trainer?: TrainerState
  training?: boolean
  planner?: Planner
  journal?: boolean
  planningDemo?: boolean
  statisticsDemo?: boolean
  context?: Context
  lab?: Lab
  settings: Settings
  productiveMinutes: number
  collection: Collection
  garden: Scene
  session: Session
  monitors: Monitor[]
  library: Library
  recovery: boolean
  active: boolean
  error: string | null
}
export type Command =
  | import('./windows').WindowsCommand
  | { type: 'restart'; run: string; phase: number }
  | TrainerCommand
  | PlanningCommand
  | { type: 'lab'; value: Lab | null; replay?: boolean }
  | { type: 'touch'; value: Preferences }
  | { type: 'environment'; value: Settings }
  | { type: 'photo'; pixels: Uint8ClampedArray }
  | BookAction
  | PracticeAction
  | GardenCommand
  | { type: 'tab'; value: Library['tab'] }
  | { type: 'selectRoutine' | 'deleteRoutine'; value: string }
  | { type: 'saveRoutine'; value: Routine }
  | { type: 'recover' | 'discard' }
  | { type: 'style'; value: Style }
  | {
      type: 'start' | 'pause' | 'reset' | 'end' | 'visibility' | 'minimize' | 'quit'
      run?: string
      phase?: number
    }
  | { type: 'minutes' | 'size' | 'monitor' | 'seek' | 'mode'; value: number }
  | { type: 'preview'; value: Pose | null }

export function initial(monitor: number): Session {
  return {
    routine: null,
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
  // The bank covers the entire run. Derive the lap from absolute time, even
  // if the renderer or the main process misses multiple boundaries.
  const totalElapsed = s.bank + (s.since === null ? 0 : Math.max(0, now - s.since))
  const phases = s.routine?.phases
  let phaseIndex = 0,
    phaseStart = 0,
    duration = (s.mode || s.minutes * 60) * 1000,
    totalDuration = 0
  if (phases) {
    for (const [index, p] of phases.entries()) {
      const ms = s.mode === 40 ? 10000 : p.minutes * 60000
      if (totalElapsed >= totalDuration) {
        phaseIndex = index
        phaseStart = totalDuration
        duration = ms
      }
      totalDuration += ms
    }
  } else totalDuration = duration
  const elapsed = totalElapsed - phaseStart
  const complete = totalElapsed >= totalDuration
  const running = s.since !== null && !complete
  const leaving = s.fromGarden && totalElapsed < exitMs
  const returned = !s.scrubbing && totalElapsed >= totalDuration + celebrateMs
  return {
    phaseIndex,
    phaseStart,
    totalDuration,
    totalElapsed,
    totalRemaining: Math.ceil(Math.max(0, totalDuration - totalElapsed) / 1000),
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
      return t.running ? { ...s, bank: t.totalElapsed, since: null } : s
    case 'end':
      return { ...reset, visible: false }
    case 'restart':
    case 'reset':
      if (s.routine && !t.complete && !s.scrubbing && (s.since !== null || s.bank)) {
        return { ...reset, bank: t.phaseStart, visible: s.visible && (t.phaseIndex > 0 || !s.fromGarden) }
      }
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
        ? {
            ...reset,
            mode: c.value as Mode,
            routine: c.value === 40 ? demoRoutine : null,
            beforeTest: c.value ? (s.mode ? s.beforeTest : s.visible && !t.complete) : undefined,
            visible: !c.value && !!s.beforeTest,
          }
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
            bank: t.totalDuration * Math.max(0, Math.min(1, c.value)),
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
            bank: Math.min(t.totalElapsed, t.totalDuration),
            since: null,
            scrubbing: true,
            visible: true,
          }
        : s
    default:
      return s
  }
}
