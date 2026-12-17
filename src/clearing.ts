import { companion } from './companions'
import type { Environment } from './environment'
import { gardenGesture } from './atmosphere'
import { brush, basket, berry, hero, spark, type Surface } from './harvestArt'
import { desktopMs, deliveryMs, mealEnd, tripAge, type Scene } from './rewards'
import { exitMs, celebrateMs, read, type Session } from './session'
import { snorlax } from './snorlax'

import { period } from './clips'

export const clearingHeight = 180
export const floorY = 135

function drifting(g: Surface, now: number) {
  const { box } = brush(g)
  for (let i = 0; i < 5; i++) {
    const tick = (now + 7400 * i) % 17600
    if (tick > 9000) continue
    const x = 18 + 31 * i + Math.round(11 * Math.sin(tick / 1120)) + Math.floor(tick / 290)
    const y = 12 + Math.floor(tick / 79)
    const lift = Math.floor(tick / 240) % 3
    box(x, y, 3, 1, '#558948')
    box(x + 1, y - 1, 2 + lift, 1, '#a8cd4f')
    box(x + 3, y - 2, 1, 1, '#fffa94')
  }
  for (let i = 0; i < 7; i++) {
    const age = (now + 950 * i) % 8300
    if (age < 940) spark(g, 25 + ((i * 91) % 148), 67 + ((i * 27) % 96), age > 380 && age < 650 ? 2 : 1)
  }
}

export function clearing(
  g: Surface,
  s: Session,
  scene: Scene,
  now: number,
  wide: boolean,
  environment?: Environment,
) {
  const { pantry: p, meal, trip } = scene
  const off = wide ? floorY - 67 : 0,
    ground = off + 67
  const { oval } = brush(g)
  const t = read(s, now)
  const age = tripAge(trip, now),
    delivery = age < deliveryMs
  const actor = companion(delivery ? (scene.returning ?? scene.partner) : scene.partner)
  const entering = delivery && age >= desktopMs
  const stamp = age - desktopMs
  if (wide && !environment) drifting(g, now)
  const feeding = meal && now < mealEnd(meal)
  const held = feeding && (now - meal.start) * meal.rate < 800 ? meal.count : 0
  const collecting = !!trip && age >= 0 && stamp < 1670
  const stash = Math.max(0, p.berries + held - (trip && stamp < 1670 ? trip.amount : 0))
  if (collecting) {
    // The basket travels with the companion. Saved fruit waits on the cloth.
    if (stash) oval(134, ground, 10, 2, '#769552')
    for (let j = 0; j < Math.min(stash, 3); j++)
      berry(g, 134 + (stash === 1 ? 0 : [-5, 5, 0][j]), ground - (j === 2 ? 9 : 5), p.eaten + j)
  } else {
    oval(134, ground, 12, 2, '#769552')
    basket(g, 134, ground + (stamp >= 1670 && stamp < 1790 ? 1 : 0), stash, p.eaten - held)
  }
  const still = environment?.reduced && !feeding && !delivery
  snorlax(
    g,
    off,
    still ? 500 : now,
    p.eaten,
    still ? null : meal,
    stamp > 1430 && stamp < 2230,
    (environment?.dark ?? 0) > 0.6,
  )
  if (delivery) {
    if (!entering || !trip) return
    if (stamp < 1670) {
      const u = Math.min(1, stamp / 1000)
      const x = 151 + Math.round(73 * (1 - u) ** 1.35)
      const step = stamp < 1000 ? Math.floor(stamp / 100) : Math.max(0, 7 - Math.floor((stamp - 1000) / 88))
      const behind = actor.id === 'mew' ? 0 : stamp < 1000 ? 10 : Math.min(10, step * 4)
      oval(x - behind, ground, 15, 2, '#739859')
      actor.carry(g, x, ground, step, stamp < 1000, trip.amount, trip.first)
    } else {
      const x = 127 + Math.min(15, Math.floor((stamp - 1670) / 18))
      oval(x + 24, ground, 13, 2, '#739859')
      hero(g, x, ground - 47, 'Celebrating', stamp - 1670, true, actor.id)
      if (stamp < 2130) {
        spark(g, 122, ground - 17, 2)
        spark(g, 142, ground - 23, 2)
      }
    }
    return
  }
  const over = t.elapsed - t.duration - celebrateMs
  const coming = !trip && t.returned && over < exitMs
  const home = !s.visible && !t.running && !s.bank && !s.scrubbing && !t.complete
  if (home || t.leaving || t.returned) {
    const away = t.leaving ? t.elapsed / exitMs : coming ? 1 - over / exitMs : 0
    const x = 142 + Math.round(62 * away)
    const gesture =
      environment && !feeding && !t.leaving && !coming ? gardenGesture(environment, now, wide) : undefined
    const clip = gesture ?? actor.gardenIdle(still ? 0 : now)
    oval(x + 24, ground - 1, 15, 3, '#98bf56')
    oval(x + 24, ground - 1, 11, 2, '#73a654')
    const moving = t.leaving || coming
    hero(
      g,
      x,
      ground - 47,
      moving ? 'Running' : clip.pose,
      moving ? ((t.leaving ? t.elapsed : over) * period('Running') * 1.9) / exitMs : clip.tick,
      !t.leaving,
      actor.id,
      false,
      gesture?.sleep ? 2 : 0,
    )
    if (gesture?.sleep) {
      const { box } = brush(g, x + 2, ground - 36 - Math.floor((now % 2400) / 440))
      box(0, 0, 4, 1, '#fffae6')
      box(2, 1, 1, 1, '#fffae6')
      box(1, 2, 1, 1, '#fffae6')
      box(0, 3, 4, 1, '#fffae6')
    }
  }
}
