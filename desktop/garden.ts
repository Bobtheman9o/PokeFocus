import {
  batch,
  busy,
  canFeed,
  desktopMs,
  emptyPantry,
  growth,
  mealEnd,
  scene,
  stage,
  type GardenCommand,
  type Scene,
} from '../src/rewards'
import type { Saves } from './storage'
import { species } from '../src/collection'

// Playback never grants a reward. A missed arrival can be replayed from
// just inside the clearing even when there is no longer an active run.
export class GardenState {
  real: Scene
  lab = scene()
  constructor(private saves: Saves) {
    this.real = scene(saves.pantry())
  }
  earned(amount: number, now: number) {
    const g = this.real
    g.pantry = this.saves.pantry()
    if (amount)
      g.trip = {
        start: Math.max(now, mealEnd(g.meal)),
        amount,
        rate: 1,
        first: g.pantry.eaten + g.pantry.berries - amount,
      }
  }
  replay(now: number) {
    const g = this.real,
      p = g.pantry
    if (!p.pending || busy(g, now)) return
    g.trip = {
      start: now - desktopMs,
      rate: 1,
      amount: p.pending,
      first: Math.max(0, p.eaten + p.berries - p.pending),
    }
  }
  command(c: GardenCommand, now: number, test: boolean) {
    const g = test ? this.lab : this.real,
      p = g.pantry
    const rate = g.slow ? 0.5 : 1
    if (c.type === 'seen') {
      if (!test && p.pending && c.revision === p.revision && !busy(g, now)) {
        this.saves.acknowledge(p.revision)
        g.pantry = this.saves.pantry()
      }
      return
    }
    if (c.type === 'feed') {
      if (c.demo !== test || (test && !g.demo) || busy(g, now) || !canFeed(p, c.count, c.revision)) return
      if (!test && !this.saves.feed(c.count, c.revision, now)) return
      g.meal = { start: now, rate, count: c.count, before: p.eaten }
      g.pantry = test
        ? { ...p, berries: p.berries - c.count, eaten: p.eaten + c.count, revision: p.revision + 1 }
        : this.saves.pantry()
      return
    }
    if (!test) return
    if (c.action === 'back') {
      this.lab = scene()
      return
    }
    if (c.action === 'open' || c.action === 'reset') {
      this.lab = {
        ...scene({ ...emptyPantry(), berries: 12, revision: p.revision + 1 }),
        demo: true,
      }
      return
    }
    if (!g.demo || busy(g, now)) return
    if (c.action === 'courier' && Number.isInteger(c.index) && species[c.index!]) {
      g.partner = species[c.index!].id
    } else if (c.action === 'stage' && Number.isInteger(c.index) && growth[c.index!] !== undefined) {
      g.pantry = { ...p, eaten: growth[c.index!], revision: p.revision + 1 }
      g.meal = null
    } else if (c.action === 'speed') g.slow = !g.slow
    else if (c.action === 'deliver') {
      g.trip = { start: now, rate, amount: batch, first: p.eaten + p.berries }
      g.pantry = { ...p, berries: p.berries + batch, revision: p.revision + 1 }
    } else if (c.action === 'grow') {
      const target = growth[stage(p.eaten) + 1]
      if (!target) return
      g.meal = { start: now, rate, count: 1, before: target - 1 }
      g.pantry = { ...p, eaten: target, revision: p.revision + 1 }
    }
  }
}
