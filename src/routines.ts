import type { Style } from './session'

export const kinds = ['Preparation', 'Focus', 'Review', 'Break'] as const
export type Phase = { kind: (typeof kinds)[number]; name: string; minutes: number }
export type Routine = { id: string; name: string; phases: Phase[] }
export type Library = {
  routines: Routine[]
  selected: string | null
  tab: 'timer' | 'routines'
  minutes: number
  style: Style
  size: number
  monitor: number
}

export const starter: Routine = {
  id: 'study-session',
  name: 'Study Session',
  phases: kinds.map((kind, i) => ({ kind, name: kind, minutes: [3, 17, 5, 5][i] })),
}
export const demoRoutine: Routine = { ...starter, id: 'demo', name: 'Routine test' }

export const validMinutes = (n: number) => Number.isInteger(n) && n >= 1 && n <= 180
const label = (v: unknown) => typeof v === 'string' && v.trim().length > 0 && v.length <= 60
export function validRoutine(r: Routine): boolean {
  return (
    !!r &&
    typeof r.id === 'string' &&
    /^[a-z0-9-]{1,64}$/i.test(r.id) &&
    label(r.name) &&
    Array.isArray(r.phases) &&
    r.phases.length > 0 &&
    r.phases.every((p) => !!p && kinds.includes(p.kind) && label(p.name) && validMinutes(p.minutes))
  )
}
export function copyRoutine(r: Routine): Routine {
  return {
    id: r.id,
    name: r.name.trim(),
    phases: r.phases.map(({ kind, name, minutes }) => ({ kind, name: name.trim(), minutes })),
  }
}
export const totalMinutes = (r: Routine) => r.phases.reduce((v, p) => v + p.minutes, 0)
export function clock(seconds: number) {
  const pair = (v: number) => String(v).padStart(2, '0')
  return pair(Math.floor(seconds / 60)) + ':' + pair(seconds % 60)
}
