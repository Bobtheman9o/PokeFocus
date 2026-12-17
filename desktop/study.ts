import { sampleSession, validLab, validPreferences, type Lab, type Preferences } from '../src/touch'
import { randomUUID } from 'node:crypto'
import {
  initial,
  read,
  update,
  type Command,
  type Monitor,
  type Session,
  type Snapshot,
} from '../src/session'
import { copyRoutine, validRoutine, type Library } from '../src/routines'
import { Saves, type Run } from './storage'
import { GardenState } from './garden'
import { busy, desktopMs, scene, tripAge } from '../src/rewards'
import { practiceBook, type Collection } from '../src/collection'
import { preview } from './practice'

function idle(l: Library): Session {
  const { minutes, size, monitor, style } = l
  const routine = l.tab === 'routines' ? (l.routines.find((r) => r.id === l.selected) ?? null) : null
  return { ...initial(monitor), minutes, size, style, routine }
}

function edit(l: Library, c: Command): Library {
  const list = l.routines
  switch (c.type) {
    case 'tab':
      if (c.value === 'timer' || c.value === 'routines') return { ...l, tab: c.value }
      break
    case 'selectRoutine':
      if (list.some((r) => r.id === c.value)) return { ...l, selected: c.value }
      break
    case 'saveRoutine': {
      if (!validRoutine(c.value)) break
      const r = copyRoutine(c.value)
      const routines = list.some((v) => v.id === r.id)
        ? list.map((v) => (v.id === r.id ? r : v))
        : [...list, r]
      return { ...l, routines, tab: 'routines', selected: r.id }
    }
    case 'deleteRoutine': {
      if (c.value !== l.selected) break
      const routines = list.filter((r) => r.id !== c.value)
      return { ...l, routines, selected: routines[0]?.id ?? null }
    }
  }
  return l
}

export class Study {
  private productiveMinutes: number
  private settings: Snapshot['settings']
  private book: Collection
  private practice: Collection | null = null
  private lab?: Lab
  private testTouch?: Preferences
  private partner?: string
  garden: GardenState
  session: Session
  library: Library
  private run: Run | null
  recovery: boolean
  error: string | null = null
  constructor(private saves: Saves) {
    this.productiveMinutes = saves.productiveMinutes()
    this.settings = saves.settings(this.productiveMinutes)
    this.book = saves.collection()
    this.garden = new GardenState(saves)
    const { library, pending } = saves.load()
    this.library = library
    this.session = pending?.session ?? idle(library)
    this.run = pending?.run ?? null
    if (this.run) this.partner = saves.runPartner(this.run.id)
    this.recovery = !!pending
  }
  snapshot(monitors: Monitor[]): Snapshot {
    const collection = this.practice ?? this.book
    const garden = this.session.mode ? this.garden.lab : this.garden.real
    const partner = this.lab?.id ?? this.partner ?? garden.partner ?? collection.equipped
    return {
      collection,
      lab: this.lab,
      settings: this.testTouch ? { ...this.settings, touch: this.testTouch } : this.settings,
      productiveMinutes: this.productiveMinutes,
      garden: { ...garden, partner },
      session: this.session,
      monitors,
      library: this.library,
      active: !!this.run,
      recovery: this.recovery,
      error: this.error,
    }
  }
  // Display fallback is temporary. Only an explicit user selection writes
  // a new preferred monitor.
  display(monitors: Monitor[], primary: number) {
    const desired = this.session.mode ? this.session.monitor : this.library.monitor
    const monitor = monitors.some((m) => m.id === desired) ? desired : primary
    this.session = { ...this.session, monitor }
  }
  checkpoint(now: number) {
    if (!this.run || this.recovery) return
    const amount = this.saves.save(undefined, { run: this.run, session: this.session, now })
    if (read(this.session, now).complete) {
      this.garden.earned(amount ?? 0, now)
      this.productiveMinutes = this.saves.productiveMinutes()
      this.garden.real.returning = this.partner
      this.partner = undefined
      this.book = this.saves.collection()
      this.run = null
    }
  }
  replay(now: number) {
    if (
      !this.book.discovery &&
      !this.run &&
      !this.session.mode &&
      (!this.session.visible || read(this.session, now).returned)
    )
      this.garden.replay(now)
  }
  dispatch(c: Command, now: number, monitors: Monitor[]) {
    if (!c || typeof c !== 'object') return
    const s = this.session,
      l = this.library,
      t = read(s, now)
    if (this.recovery) {
      if (!this.run || (c.type !== 'recover' && c.type !== 'discard')) return
      if (c.type === 'discard') {
        this.saves.save(undefined, { run: this.run, session: s, now, end: true })
        this.run = null
        this.partner = undefined
        this.session = { ...idle(l), monitor: s.monitor }
      } else {
        const resumed = update(s, { type: 'start' }, now, monitors)
        this.saves.save(undefined, { run: this.run, session: resumed, now })
        this.session = resumed
      }
      this.recovery = false
      return
    }
    if (t.complete && this.run) this.checkpoint(now)
    if (c.type === 'touch') {
      if (!validPreferences(c.value)) return
      if (s.mode) this.testTouch = structuredClone(c.value)
      else {
        const next = { ...this.settings, touch: structuredClone(c.value) }
        if (this.saves.saveSettings(next)) this.settings = next
      }
      return
    }
    if (c.type === 'environment') {
      if (!s.mode && this.saves.saveSettings(c.value)) this.settings = structuredClone(c.value)
      return
    }
    if ((this.practice ?? this.book).discovery && c.type !== 'welcome') return
    if (c.type === 'lab') {
      if (!s.mode || this.run || this.practice || this.garden.lab.demo || (!this.lab && t.running)) return
      if (c.value === null) {
        if (!this.lab) return
        this.lab = undefined
        this.session = { ...initial(s.monitor), mode: 10, size: s.size }
      } else if (validLab(c.value)) {
        if (!this.lab || this.lab.scene !== c.value.scene || !s.visible || t.complete || c.replay === true)
          this.session = sampleSession(s, c.value, now)
        this.lab = structuredClone(c.value)
      }
      return
    }
    if (this.lab && !['pause', 'start', 'reset', 'end', 'visibility', 'size', 'monitor'].includes(c.type))
      return
    if (c.type === 'practice') {
      if (!s.mode || this.garden.lab.demo) return
      if (c.action === 'open') {
        if (t.running) return
        this.session = update(s, { type: 'end' }, now, monitors)
        this.practice = practiceBook(now)
      } else if (this.practice) {
        if (c.action === 'back' || c.action === 'reset') {
          this.session = update(s, { type: 'end' }, now, monitors)
          this.practice = c.action === 'back' ? null : practiceBook(now)
        } else if (c.action === 'lap') {
          const lap = update(
            update(s, { type: 'end' }, now, monitors),
            { type: 'mode', value: 10 },
            now,
            monitors,
          )
          this.session = t.running ? lap : update(lap, { type: 'start' }, now, monitors)
        } else this.practice = preview(this.practice, c, now)
      }
      return
    }
    if (
      c.type === 'hatch' ||
      c.type === 'incubate' ||
      c.type === 'welcome' ||
      c.type === 'equip' ||
      c.type === 'nickname' ||
      c.type === 'favourite'
    ) {
      if (s.mode) {
        if (c.practice === true && this.practice && !(t.running && c.type === 'hatch'))
          this.practice = preview(this.practice, c, now)
        return
      }
      if (
        c.practice ||
        ((c.type === 'hatch' || c.type === 'incubate') && (this.run || busy(this.garden.real, now)))
      )
        return
      const previous = this.book
      this.book = this.saves.manage(c, now)
      if (this.book.discovery) this.book.discovery.started = previous.discovery?.started ?? now
      if (!this.run && (c.type === 'equip' || c.type === 'welcome') && !busy(this.garden.real, now))
        this.garden.real.returning = undefined
      return
    }
    if (this.practice) return
    if (c.type === 'demo' || c.type === 'seen' || c.type === 'feed') {
      if (c.type === 'demo') {
        if (!s.mode || t.running) return
        if (c.action === 'open') this.session = update(s, { type: 'end' }, now, monitors)
      }
      this.garden.command(c, now, !!s.mode)
      return
    }
    if (c.type === 'mode' && this.run) return
    const pickup = tripAge(this.garden.real.trip, now) < desktopMs
    // The usual celebration ends earlier than pickup. During this extra
    // second the visibility switch still controls the current desktop pet.
    const next =
      pickup && t.complete && c.type === 'visibility'
        ? { ...s, visible: !s.visible }
        : update(s, c, now, monitors)
    if (s.mode || next.mode) {
      if (s.mode !== next.mode) {
        this.testTouch = undefined
        this.garden.lab = scene()
        this.garden.real.trip = null
        this.garden.real.returning = undefined
      }
      this.session = next.mode ? next : idle(l)
      return
    }
    if (!this.run) {
      const changed = edit(l, c)
      if (changed !== l) {
        this.saves.save(changed)
        this.library = changed
        this.garden.real.trip = null
        this.garden.real.returning = undefined
        this.session = { ...idle(changed), monitor: s.monitor, visible: s.visible && !t.complete }
        return
      }
    }
    if (next === s) return
    if (c.type === 'minutes' && (this.run || l.tab !== 'timer')) return
    if (c.type === 'style' && this.run) return
    if (c.type === 'start' && l.tab === 'routines' && !s.routine) return
    const library =
      c.type === 'monitor' || c.type === 'minutes' || c.type === 'size' || c.type === 'style'
        ? { ...l, [c.type]: next[c.type] }
        : l
    const ending = c.type === 'end' || (c.type === 'reset' && !s.routine)
    const run = c.type === 'start' && !this.run ? { id: randomUUID(), startedAt: now } : this.run
    const session =
      c.type === 'start' && !this.run && next.routine
        ? { ...next, routine: copyRoutine(next.routine) }
        : next
    // Publish only committed state. Ending a run retains the last position,
    // even though the panel has already calculated its reset state.
    this.saves.save(
      library === l ? undefined : library,
      run ? { run, now, session: ending ? s : session, end: ending } : undefined,
    )
    this.session = session
    if (run && !this.run) this.partner = this.book.equipped
    if (ending) this.partner = undefined
    if (!this.run || ending) this.garden.real.returning = undefined
    if (['start', 'end', 'reset', 'minutes'].includes(c.type) || (c.type === 'visibility' && !pickup))
      this.garden.real.trip = null
    this.library = library
    this.run = ending ? null : run
  }
}
