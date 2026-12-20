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
import { contextFor } from './planner'
import { day, shift, type Planner, type Context } from '../src/planner'
import { species } from '../src/collection'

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
  training = false
  private tour?: Saves
  rollover(now: number) {
    if (this.session.mode || this.saves.trainer?.date === day(now)) return false
    this.saves.refresh(now)
    return true
  }
  journal = false
  statisticsDemo = false
  private sample?: Saves
  private plan: Planner
  private linked?: Context
  private realPet = false
  private get ledger() {
    return this.sample ?? this.saves
  }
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
  private review?: Snapshot['review']
  private summarize(finished: boolean, now: number, berries = 0) {
    if (!this.run || this.sample) return
    const s = this.session,
      r = s.routine,
      ms = this.saves.studyTime(this.run.id)
    const total = this.saves.trainer?.ms ?? ms
    const awards = this.saves.trainer?.notice?.rewards.filter((r) => r.run === this.run?.id) ?? []
    this.review = {
      bonusXp: awards.reduce((n, x) => n + x.xp, 0),
      bonusBerries: awards.reduce((n, x) => n + x.berry, 0),
      run: this.run.id,
      finished,
      restarted: this.saves.restarted(this.run.id),
      ms,
      berries,
      title: [this.linked?.name, this.linked?.title].filter(Boolean).join(' · '),
      plan: r?.name ?? 'Single timer · ' + s.minutes + ' min',
      phases: finished
        ? (r?.phases.map((p) => p.name) ?? ['Timer'])
        : (r?.phases.slice(0, read(s, now).phaseIndex).map((p) => p.name) ?? []),
      studyXp: Math.floor(total / 60000) - Math.floor((total - ms) / 60000),
    }
  }
  private run: Run | null
  recovery: boolean
  error: string | null = null
  constructor(private saves: Saves) {
    this.plan = saves.planner()
    this.productiveMinutes = saves.productiveMinutes()
    this.settings = saves.settings(this.productiveMinutes)
    this.book = saves.collection()
    this.garden = new GardenState(saves)
    const { library, pending } = saves.load()
    this.library = library
    this.session = pending?.session ?? idle(library)
    this.run = pending?.run ?? null
    if (this.run) this.partner = saves.runPartner(this.run.id)
    if (this.run) this.linked = saves.context(this.run.id)
    this.recovery = !!pending
  }
  snapshot(monitors: Monitor[]): Snapshot {
    const updated = this.saves.trainerPantry
    if (!this.session.mode && updated && updated.revision > this.garden.real.pantry.revision)
      this.garden.real.pantry = updated
    const collection = this.practice ?? this.book
    const garden = this.session.mode ? this.garden.lab : this.garden.real
    const partner = this.lab?.id ?? this.partner ?? garden.partner ?? collection.equipped
    return {
      runId: this.run?.id,
      review: this.session.mode || this.run ? undefined : this.review,
      journal: this.journal,
      training: this.training,
      trainer: this.session.mode ? this.tour?.trainer : this.saves.trainer,
      statisticsDemo: this.statisticsDemo,
      planner: this.session.mode && !this.sample ? undefined : this.plan,
      context: this.linked,
      planningDemo: !!this.sample,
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
  // A task can override the ordinary timer, routine and companion for one run only.
  settle(now: number) {
    if (
      !this.linked ||
      this.run ||
      this.sample ||
      busy(this.garden.real, now) ||
      !read(this.session, now).returned
    )
      return false
    this.session = { ...idle(this.library), monitor: this.session.monitor }
    this.linked = undefined
    return true
  }
  checkpoint(now: number) {
    if (!this.run || this.recovery) return
    const amount = this.ledger.save(undefined, { run: this.run, session: this.session, now })
    this.plan = this.ledger.planner()
    if (read(this.session, now).complete) {
      if (this.sample) {
        this.run = null
        this.partner = undefined
        return
      }
      this.summarize(true, now, amount)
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
    this.settle(now)
    const s = this.session,
      l = this.library,
      t = read(s, now)
    if (this.recovery) {
      if (!this.run || (c.type !== 'recover' && c.type !== 'discard')) return
      if (c.type === 'discard') {
        this.saves.save(undefined, { run: this.run, session: s, now, end: true })
        this.summarize(false, now)
        this.plan = this.saves.planner()
        this.run = null
        this.partner = undefined
        this.linked = undefined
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
    if ('run' in c && (c.run !== this.run?.id || c.phase !== t.phaseIndex)) return
    if (c.type === 'restart' && (!this.run || t.complete || !t.elapsed)) return
    if (c.type === 'trainer') {
      const edit = c.edit
      if (
        !edit ||
        c.demo !== !!s.mode ||
        this.lab ||
        this.practice ||
        this.sample ||
        this.statisticsDemo ||
        this.garden.lab.demo ||
        this.book.discovery
      )
        return
      if (edit.op === 'open') {
        if (this.training || (s.mode && (this.run || t.running))) return
        if (s.mode) {
          const tour = new Saves('', s.monitor, true)
          tour.previewTrainer(now)
          this.tour = tour
        } else this.saves.refresh(now)
        this.journal = this.training = true
      } else if (edit.op === 'close') {
        if (!this.training) return
        this.tour?.close()
        this.tour = undefined
        this.journal = this.training = false
      } else if (this.tour) this.tour.previewTrainer(now, edit)
      else if (!s.mode && edit.op !== 'simulate' && (this.training || edit.op === 'seen'))
        this.saves.refresh(now, edit)
      return
    }
    if (this.tour || (this.training && ['mode', 'journal', 'focus', 'plan'].includes(c.type))) return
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
    if (
      (this.practice ?? this.book).discovery &&
      c.type !== 'welcome' &&
      !(this.practice && c.type === 'practice' && c.action === 'back')
    )
      return
    if (c.type === 'journal') {
      if (
        typeof c.open !== 'boolean' ||
        c.demo !== !!s.mode ||
        this.lab ||
        this.practice ||
        this.garden.lab.demo
      )
        return
      if (this.statisticsDemo || c.statistics === true) {
        if (!c.demo || this.run || this.sample || t.running) return
        this.journal = this.statisticsDemo = c.open
        return
      }
      if (c.demo) {
        if (c.open && !this.sample) {
          if (t.running || this.run) return
          const sample = new Saves('', s.monitor, true)
          this.plan = sample.demoPlan(now)
          this.sample = sample
          this.session = { ...initial(s.monitor), size: s.size, mode: 10 }
        } else if (!c.open && this.sample) {
          this.sample.close()
          this.sample = undefined
          this.plan = this.saves.planner()
          this.session = { ...initial(s.monitor), size: s.size, mode: 10 }
          this.run = null
          this.partner = undefined
          this.linked = undefined
        }
      } else if (c.open) {
        this.plan = this.saves.editPlan({ op: 'through', date: shift(day(now), 42) }, now, [])
      }
      this.journal = c.open
      return
    }
    if (this.statisticsDemo) return
    if (c.type === 'plan' || c.type === 'focus') {
      if (c.demo !== !!this.sample || c.demo !== !!s.mode) return
      const owned = (this.sample ? species : this.book.friends).map((f) => f.id)
      if (c.type === 'plan') {
        this.plan = this.ledger.editPlan(c.edit, now, owned)
        return
      }
      if (
        this.run ||
        t.running ||
        busy(this.garden.real, now) ||
        (this.linked && !this.sample && t.complete)
      )
        return
      const f = c.value,
        link = contextFor(this.plan, f, l, owned)
      if (!link) return
      const routine = l.routines.find((r) => r.id === f.routine)
      const session = update(
        {
          ...idle(l),
          monitor: s.monitor,
          size: s.size,
          minutes: f.minutes,
          routine: routine ? copyRoutine(routine) : null,
          visible: s.visible && !t.complete,
          mode: this.sample ? (routine ? 40 : 10) : 0,
        },
        { type: 'start' },
        now,
        monitors,
      )
      const run = { id: randomUUID(), startedAt: now }
      this.ledger.save(undefined, { run, session, now, context: link })
      this.plan = this.ledger.planner()
      this.run = run
      this.linked = link
      this.session = session
      this.partner = link.partner
      this.journal = !!this.sample
      if (!this.sample) {
        this.garden.real.returning = undefined
        this.garden.real.trip = null
      }
      return
    }
    if (
      this.sample &&
      (!this.run || !['pause', 'start', 'visibility', 'end', 'reset', 'restart'].includes(c.type))
    )
      return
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
    if (this.linked && !this.run && !this.sample && t.complete) {
      if (c.type === 'visibility' && (!t.returned || tripAge(this.garden.real.trip, now) < desktopMs))
        this.session = { ...s, visible: !s.visible }
      return
    }
    const pickup = tripAge(this.garden.real.trip, now) < desktopMs
    // The usual celebration ends earlier than pickup. During this extra
    // second the visibility switch still controls the current desktop pet.
    const next =
      pickup && t.complete && c.type === 'visibility'
        ? { ...s, visible: !s.visible }
        : update(s, c, now, monitors)
    if ((s.mode || next.mode) && !this.sample) {
      if (!s.mode && next.mode) this.realPet = !!next.beforeTest
      if (s.mode !== next.mode) {
        this.testTouch = undefined
        this.garden.lab = scene()
        this.garden.real.trip = null
        this.garden.real.returning = undefined
      }
      this.session = next.mode
        ? next
        : {
            ...idle(l),
            visible: this.realPet,
            monitor: monitors.some((m) => m.id === l.monitor) ? l.monitor : (monitors[0]?.id ?? l.monitor),
          }
      this.linked = undefined
      return
    }
    if (!this.run) {
      const changed = edit(l, c)
      if (changed !== l) {
        this.saves.save(changed)
        this.library = changed
        this.linked = undefined
        this.garden.real.trip = null
        this.garden.real.returning = undefined
        this.session = { ...idle(changed), monitor: s.monitor, visible: s.visible && !t.complete }
        return
      }
    }
    if (next === s) return
    if (c.type === 'minutes' && (this.run || l.tab !== 'timer')) return
    if (c.type === 'style' && this.run) return
    if (!this.run && c.type === 'start' && l.tab === 'routines' && !s.routine) return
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
    this.ledger.save(
      library === l ? undefined : library,
      run
        ? {
            run,
            now,
            session: ending ? s : session,
            end: ending,
            before: this.run ? s : undefined,
            restart: c.type === 'restart' || (c.type === 'reset' && !ending),
          }
        : undefined,
    )
    if (run) this.plan = this.ledger.planner()
    if (ending && run) this.summarize(false, now)
    this.session =
      ending && this.linked && !this.sample
        ? { ...idle(l), monitor: s.monitor, visible: session.visible }
        : session
    if (ending || (!this.run && !pickup)) this.linked = undefined
    if (run && !this.run) this.partner = this.book.equipped
    if (ending) this.partner = undefined
    if (!this.sample && ((!this.run && !pickup) || ending)) this.garden.real.returning = undefined
    if (
      !this.sample &&
      (['start', 'end', 'reset', 'minutes'].includes(c.type) || (c.type === 'visibility' && !pickup))
    )
      this.garden.real.trip = null
    this.library = library
    this.run = ending ? null : run
  }
}
