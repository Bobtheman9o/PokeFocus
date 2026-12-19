import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { switches, type Preference } from '../src/windows'
import { read, type Snapshot } from '../src/session'
import { clock } from '../src/routines'
import { busy } from '../src/rewards'

export type Options = Record<Preference, boolean> & { exe?: string; x?: number; y?: number }
export function loadOptions(root: string): Options {
  const defaults = { startup: false, minimise: false, close: false }
  try {
    const raw = JSON.parse(readFileSync(join(root, 'windows.json'), 'utf8'))
    if (!switches.every((key) => typeof raw?.[key] === 'boolean')) return defaults
    const position = [raw.x, raw.y].every((n) => Number.isSafeInteger(n) && Math.abs(n) < 100000)
      ? { x: raw.x, y: raw.y }
      : {}
    return {
      ...position,
      startup: raw.startup,
      minimise: raw.minimise,
      close: raw.close,
      exe: typeof raw.exe === 'string' ? raw.exe : undefined,
    }
  } catch {
    return defaults
  }
}
export function saveOptions(root: string, options: Options) {
  const file = join(root, 'windows.json')
  const temp = file + '.' + crypto.randomUUID() + '.tmp'
  writeFileSync(temp, JSON.stringify(options), { flag: 'wx', flush: true })
  renameSync(temp, file)
}
export function trayState(v: Snapshot, now: number) {
  const s = v.session,
    t = read(s, now)
  const waiting = !!v.collection.discovery || v.recovery || !!s.mode
  const returning = busy(v.garden, now) || (t.complete && !t.returned)
  const name = s.routine?.phases[t.phaseIndex]?.name ?? 'Timer'
  const label = v.recovery ? 'Resume saved session' : v.active ? 'Resume studying' : 'Start studying'
  const status = v.active
    ? (v.recovery ? 'Saved' : t.running ? 'Studying' : 'Paused') + ' · ' + name + ' · ' + clock(t.remaining)
    : returning
      ? 'Finishing…'
      : 'Ready · ' + (s.routine?.name ?? s.minutes + ' min')
  return {
    label,
    status,
    phase: t.phaseIndex,
    visible: s.visible && !t.returned,
    start:
      v.recovery ||
      (!waiting && !t.running && !returning && (v.active || v.library.tab === 'timer' || !!s.routine)),
    pause: !waiting && v.active && t.running,
    toggle: !waiting && !returning,
    navigate: !waiting,
  }
}
