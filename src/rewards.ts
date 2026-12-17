import type { Session } from './session'

export const minutesPerBerry = 5
export const growth = [0, 5, 30, 120, 360] as const
export const batch = 5
export const stage = (eaten: number) => growth.filter((n) => eaten >= n).length - 1
export const desktopMs = 3100,
  deliveryMs = 5500
export const biteMs = 3550,
  stretchMs = 1350
export type Pantry = { berries: number; eaten: number; minutes: number; revision: number; pending: number }
export const emptyPantry = (): Pantry => ({ berries: 0, eaten: 0, minutes: 0, revision: 0, pending: 0 })
export function harvest(s: Session, carry: number) {
  const eligible = s.mode
    ? 0
    : s.routine
      ? s.routine.phases.reduce((v, p) => v + (p.kind === 'Break' ? 0 : p.minutes), 0)
      : s.minutes
  const total = eligible + carry
  return { eligible, amount: Math.floor(total / minutesPerBerry), minutes: total % minutesPerBerry }
}

export type Trip = { start: number; rate: number; amount: number; first: number }
export type Meal = { start: number; rate: number; count: number; before: number }
export type Scene = {
  pantry: Pantry
  trip: Trip | null
  meal: Meal | null
  demo: boolean
  slow: boolean
  partner?: string
  returning?: string
}
export function scene(pantry: Pantry = emptyPantry()): Scene {
  return { pantry, trip: null, meal: null, demo: false, slow: false }
}
export const grew = (m: Meal) => stage(m.before) !== stage(m.before + m.count)
export const mealEnd = (m: Meal | null) => (m ? m.start + (biteMs + (grew(m) ? stretchMs : 0)) / m.rate : 0)
export const tripAge = (trip: Trip | null, now: number) =>
  trip ? (now - trip.start) * trip.rate : Infinity
export const busy = (g: Scene, now: number) => mealEnd(g.meal) > now || tripAge(g.trip, now) < deliveryMs
export const canFeed = (p: Pantry, count: number, revision: number) =>
  revision === p.revision &&
  count > 0 &&
  count <= p.berries &&
  (count === 1 || count === Math.min(batch, p.berries))
export type GardenCommand =
  | { type: 'feed'; count: number; revision: number; demo: boolean }
  | { type: 'seen'; revision: number }
  | {
      type: 'demo'
      action: 'open' | 'back' | 'reset' | 'deliver' | 'grow' | 'speed' | 'stage' | 'courier'
      index?: number
    }
