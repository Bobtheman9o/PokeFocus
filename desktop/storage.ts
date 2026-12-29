import { progressionSchema, prepareTrainer, reconcile, changeTrainer } from './progression'
import type { TrainerState, Change } from '../src/progression'
import { badges, rank, thresholds, weeklyGifts, type DemoAction } from '../src/progression'
import { practiceBook } from '../src/collection'
import { validDay } from '../src/planner'
import { DatabaseSync } from 'node:sqlite'
import { account, completion, planningSchema, changePlan, readPlanner, samplePlanner } from './planner'
import type { Context, JournalEdit } from '../src/planner'
import { defaults, validSettings, type Settings } from '../src/environment'
import { changeBook, collectionSchema, loadCollection, startCollection, studyTogether } from './collection'
import type { BookAction } from '../src/collection'
import { canFeed, harvest, stage, type Pantry } from '../src/rewards'
import { day } from '../src/planner'
import { existsSync, statSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { initial, read, styles, type Session } from '../src/session'
import { starter, validMinutes, validRoutine, type Library, type Routine } from '../src/routines'

export type Run = { id: string; startedAt: number }
type Checkpoint = {
  run: Run
  session: Session
  now: number
  end?: boolean
  before?: Session
  restart?: boolean
  context?: Context
}

export function firstLibrary(monitor: number): Library {
  return {
    routines: [structuredClone(starter)],
    selected: starter.id,
    tab: 'timer',
    minutes: 25,
    style: 'Natural',
    size: 2,
    monitor,
  }
}

function validate(l: Library) {
  if (
    !l ||
    !Array.isArray(l.routines) ||
    !l.routines.every(validRoutine) ||
    new Set(l.routines.map((r) => r.id)).size !== l.routines.length ||
    (l.routines.length ? !l.routines.some((r) => r.id === l.selected) : l.selected !== null) ||
    !['timer', 'routines'].includes(l.tab) ||
    !validMinutes(l.minutes) ||
    !styles.includes(l.style) ||
    ![1, 2, 3, 4].includes(l.size) ||
    !Number.isSafeInteger(l.monitor)
  )
    throw Error('Invalid saved preferences or routines')
}

const schema = [
  'CREATE TABLE library (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL)',
  `CREATE TABLE runs (
     id TEXT PRIMARY KEY, started_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
     plan TEXT NOT NULL, elapsed_ms INTEGER NOT NULL,
     status TEXT NOT NULL CHECK(status IN ('active','completed','ended'))
   );
   CREATE UNIQUE INDEX one_active ON runs(status) WHERE status='active';
   CREATE TABLE phases (
     run_id TEXT NOT NULL REFERENCES runs(id), ordinal INTEGER NOT NULL,
     kind TEXT NOT NULL, name TEXT NOT NULL, planned_ms INTEGER NOT NULL, elapsed_ms INTEGER NOT NULL,
     status TEXT NOT NULL CHECK(status IN ('completed','ended')), PRIMARY KEY(run_id,ordinal)
   )`,
  `CREATE TABLE garden (
     id INTEGER PRIMARY KEY CHECK(id=1), berries INTEGER NOT NULL CHECK(berries>=0),
     eaten INTEGER NOT NULL CHECK(eaten>=0), minutes INTEGER NOT NULL CHECK(minutes>=0),
     revision INTEGER NOT NULL DEFAULT 0
   );
   INSERT INTO garden VALUES (1,0,0,0,0);
   CREATE TABLE harvests (
     run_id TEXT PRIMARY KEY REFERENCES runs(id), eligible INTEGER NOT NULL,
     amount INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0
   );
   CREATE INDEX unseen ON harvests(seen) WHERE seen=0`,
  collectionSchema,
  'CREATE TABLE environment (id INTEGER PRIMARY KEY CHECK(id=1), settings TEXT NOT NULL)',
  planningSchema,
  `CREATE TABLE IF NOT EXISTS goal_history(date TEXT PRIMARY KEY, targets TEXT NOT NULL, weekly INTEGER);
   CREATE TABLE IF NOT EXISTS growth_dates(stage INTEGER PRIMARY KEY, stamp INTEGER NOT NULL, date TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS run_clock(id TEXT PRIMARY KEY REFERENCES runs(id), start_offset INTEGER, end_offset INTEGER, partial INTEGER NOT NULL);
   CREATE INDEX IF NOT EXISTS runs_recent ON runs(started_at DESC);
   INSERT OR IGNORE INTO run_clock SELECT id,NULL,NULL,1 FROM runs WHERE status='active' AND id NOT IN (SELECT run_id FROM run_context);`,
  progressionSchema,
]

// Only the main process owns this connection. The library blob preserves
// user ordering. An independent plan on each run survives edits and deletion.
export class Saves {
  private db: DatabaseSync
  private dirty = false
  trainer?: TrainerState
  trainerPantry?: Pantry
  private staged?: TrainerState
  constructor(
    private directory: string,
    monitor: number,
    private disposable = false,
    opened = Date.now(),
  ) {
    if (!disposable) mkdirSync(directory, { recursive: true })
    const file = join(directory, 'study.sqlite')
    const existing = !disposable && existsSync(file)
    if (existing && statSync(file).size === 0) throw Error('Empty save file')
    this.db = new DatabaseSync(disposable ? ':memory:' : file)
    try {
      this.db.exec('PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000')
      if (!disposable && this.db.prepare('PRAGMA quick_check').get()?.quick_check !== 'ok')
        throw Error('Save validation failed')
      const row = this.db.prepare('PRAGMA user_version').get()!
      const v = Number(row.user_version)
      if (existing && v < 1) throw Error('Unrecognized save version')
      if (v > schema.length) throw Error('Newer save version')
      if (v < schema.length) {
        if (v) this.backup('migration')
        this.transaction(() => {
          for (let index = v; index < schema.length; index++) {
            this.db.exec(schema[index])
            if (index === 0) this.writeLibrary(firstLibrary(monitor))
            if (index === 3) startCollection(this.db)
            if (index === 6) {
              const goals = this.planner().goals
              this.db
                .prepare('INSERT OR IGNORE INTO goal_history VALUES(?,?,NULL)')
                .run(day(), JSON.stringify(goals))
            }
            if (index === 7) {
              prepareTrainer(this.db, day(opened))
              if (!disposable) this.progress(opened, undefined, true)
            }
            this.db.exec('PRAGMA user_version=' + (index + 1))
          }
          this.load()
          this.collection()
        })
      }
      if (!disposable && !this.trainer) this.refresh(opened)
    } catch (error) {
      this.db.close()
      throw error
    }
  }
  private transaction(work: () => void) {
    this.staged = undefined
    this.db.exec('BEGIN IMMEDIATE')
    try {
      work()
      const pantry = this.staged ? this.pantry() : undefined
      this.db.exec('COMMIT')
      if (this.staged) {
        this.trainer = this.staged
        this.trainerPantry = pantry
      }
      this.dirty = true
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }
  private progress(now: number, run?: string, migration = false, edit?: Change, finish?: string) {
    if (this.disposable) return
    const inputs = {
      plan: this.planner(),
      book: this.collection(),
      library: this.load().library,
      decor: this.productiveMinutes(),
    }
    if (edit) changeTrainer(this.db, inputs, day(now), edit)
    this.staged = reconcile(this.db, inputs, day(now), { run, migration, finish })
  }
  refresh(now: number, edit?: Change) {
    this.transaction(() => this.progress(now, undefined, false, edit))
  }
  // Only an in-memory instance can exercise simulated progress.
  previewTrainer(now: number, edit?: Change | DemoAction) {
    if (!this.disposable) throw Error('Use an isolated demo')
    this.transaction(() => {
      const action = edit?.op === 'simulate' ? edit.action : undefined
      const reset = !this.trainer || action === 'new' || action === 'seasoned' || action === 'complete'
      const date =
        edit?.op === 'simulate' && action === 'date' && validDay(edit.date ?? '')
          ? edit.date!
          : (this.trainer?.date ?? day(now))
      const db = this.db
      if (reset) {
        for (const table of [
          'bonus_berries',
          'quest_completions',
          'xp_awards',
          'trainer_notices',
          'cosmetics',
          'outfit',
          'trophies',
          'replacements',
          'challenges',
          'trainer',
        ])
          db.exec('DELETE FROM ' + table)
        db.exec('UPDATE garden SET berries=0,revision=0')
        prepareTrainer(db, '1900-01-01')
      }
      const inputs = { plan: this.planner(), book: practiceBook(now), library: firstLibrary(1), decor: 0 }
      const metrics: Record<string, number> = reset
        ? { friends: 1, bond: 1, size: 1, minutes: 0 }
        : { ...this.trainer!.metrics }
      if (action === 'seasoned' || action === 'complete' || !edit) {
        Object.assign(metrics, {
          minutes: 2650,
          active: 12,
          best: 19,
          days: 52,
          sessions: 93,
          focus: 1675,
          review: 295,
          subjects: 4,
          partners: 5,
          tasks: 18,
          routines: 15,
          friends: 6,
          bond: 4,
          closest: 0,
          eaten: 90,
          size: 3,
          decor: 7,
        })
        if (action === 'complete') for (const b of badges) metrics[b.metric] = b.target
        db.prepare('UPDATE trainer SET profile=?').run(
          JSON.stringify({ name: 'Rowan', widget: true, notify: true }),
        )
        db.prepare('UPDATE outfit SET data=?').run(
          JSON.stringify({
            avatar: 'Classic Red',
            border: 'Royal',
            background: 'Moonrise',
            pin: 'Sunburst',
            effect: 'Fireflies',
            showcase: ['minutes-60', 'best-7', 'friends-5'],
          }),
        )
        for (const id of weeklyGifts.slice(0, action === 'complete' ? undefined : 4))
          db.prepare("INSERT INTO cosmetics VALUES(?,'demo')").run(id)
      }
      if (edit && edit.op !== 'simulate') changeTrainer(db, inputs, date, edit)
      if (action === 'gain') metrics.minutes += 5
      if (action === 'badge') {
        const next =
          badges.find((b) => b.metric === 'sessions' && !this.trainer!.unlocked[b.id]) ??
          badges.find((b) => !this.trainer!.unlocked[b.id])
        if (next) metrics[next.metric] = next.target
      }
      let demoBonus = 0
      if (action === 'level' || action === 'many') {
        const xp = this.trainer!.xp
        const up = thresholds[Math.min(99, rank(xp) + (action === 'level' ? 0 : 3))] - xp
        if (up > 0) demoBonus = up
      }
      this.staged = reconcile(db, inputs, date, {
        demoMetrics: metrics,
        demoQuest: action === 'quest',
        demoBonus,
        migration: reset,
      })
      if (metrics.friends >= 3) {
        this.staged.equipped = 'squirtle'
        this.staged.favourite = 'pikachu'
      }
    })
  }
  private writeLibrary(l: Library) {
    validate(l)
    this.db
      .prepare('INSERT INTO library VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data')
      .run(JSON.stringify(l))
  }
  load() {
    const library: Library = JSON.parse(
      String(this.db.prepare('SELECT data FROM library WHERE id=1').get()?.data),
    )
    validate(library)
    const row = this.db.prepare("SELECT * FROM runs WHERE status='active'").get()
    if (!row) return { library, pending: null }
    const plan: { minutes: number; routine: Routine | null; fromGarden: boolean } = JSON.parse(
      String(row.plan),
    )
    if (
      !validMinutes(plan.minutes) ||
      (plan.routine !== null && !validRoutine(plan.routine)) ||
      typeof plan.fromGarden !== 'boolean'
    )
      throw Error('Invalid saved plan')
    const bank = Number(row.elapsed_ms)
    const session = {
      ...initial(library.monitor),
      size: library.size,
      style: library.style,
      bank,
      routine: plan.routine,
      minutes: plan.minutes,
      fromGarden: plan.fromGarden,
    }
    if (!Number.isSafeInteger(bank) || bank < 0 || read(session, 0).complete)
      throw Error('Invalid saved progress')
    return { library, pending: { session, run: { id: String(row.id), startedAt: Number(row.started_at) } } }
  }
  save(library?: Library, point?: Checkpoint) {
    if (point && !!point.session.mode !== this.disposable) throw Error('Test sessions cannot be saved')
    if (!point && !library) return
    let award = 0
    this.transaction(() => {
      if (library) this.writeLibrary(library)
      if (point) {
        award = this.record(point)
        const time = read(point.session, point.now)
        const finish = time.complete ? day(point.now - (time.totalElapsed - time.totalDuration)) : undefined
        this.progress(point.now, point.run.id, false, undefined, finish)
      }
    })
    return award
  }
  collection() {
    return loadCollection(this.db)
  }
  planner() {
    return readPlanner(this.db)
  }
  editPlan(e: JournalEdit, now: number, owned: string[]) {
    this.transaction(() => {
      changePlan(this.db, e, now, owned)
      this.progress(now)
    })
    return this.planner()
  }
  demoPlan(now: number) {
    if (!this.disposable) throw Error('Demo requires disposable database')
    this.transaction(() => samplePlanner(this.db, now))
    return this.planner()
  }
  restarted(run: string) {
    return !!this.db.prepare('SELECT 1 FROM run_context WHERE run_id=? AND attempt>0').get(run)
  }
  studyTime(run: string) {
    return Number(
      this.db.prepare('SELECT coalesce(sum(ms),0) ms FROM productive WHERE run_id=?').get(run)!.ms,
    )
  }
  context(run: string): Context | undefined {
    const r = this.db.prepare('SELECT context FROM run_context WHERE run_id=?').get(run)
    if (r) {
      const c = JSON.parse(String(r.context))
      if (c.task || c.subject) return c
    }
  }
  // Use terminal phase receipts, including verified pre-harvest sessions.
  // Earlier laps of an abandoned routine do not count.
  productiveMinutes() {
    return Number(
      this.db
        .prepare(
          `SELECT coalesce(sum(p.planned_ms),0)/60000 AS minutes
      FROM phases p JOIN runs r ON r.id=p.run_id
      WHERE r.status='completed' AND p.status='completed'
      AND p.kind IN ('Preparation','Focus','Review')
      AND p.elapsed_ms=p.planned_ms AND p.planned_ms>0 AND p.planned_ms%60000=0`,
        )
        .get()!.minutes,
    )
  }
  settings(minutes: number): Settings {
    const row = this.db.prepare('SELECT settings FROM environment WHERE id=1').get()
    if (!row) return structuredClone(defaults)
    const prefs = JSON.parse(String(row.settings))
    // Pre-4D profiles have no interaction preferences.
    if (prefs && !Object.hasOwn(prefs, 'touch')) prefs.touch = { ...defaults.touch }
    if (prefs && !Object.hasOwn(prefs, 'developer')) prefs.developer = false
    if (!validSettings(prefs, minutes)) throw Error('Invalid environment preferences')
    return prefs
  }
  saveSettings(settings: Settings) {
    if (!validSettings(settings, this.productiveMinutes())) return false
    this.transaction(() =>
      this.db.prepare('INSERT OR REPLACE INTO environment VALUES(1,?)').run(JSON.stringify(settings)),
    )
    return true
  }
  runPartner(id: string) {
    return String(this.db.prepare('SELECT partner FROM run_partners WHERE run_id=?').get(id)!.partner)
  }
  manage(c: BookAction, now: number) {
    this.transaction(() => {
      changeBook(this.db, c, now)
      this.progress(now)
    })
    return this.collection()
  }
  pantry(): Pantry {
    const row = this.db
      .prepare(
        'SELECT *, (SELECT coalesce(sum(amount),0) FROM harvests WHERE seen=0) AS pending FROM garden WHERE id=1',
      )
      .get()!
    return {
      berries: Number(row.berries),
      minutes: Number(row.minutes),
      eaten: Number(row.eaten),
      revision: Number(row.revision),
      pending: Number(row.pending),
    }
  }
  acknowledge(revision: number) {
    this.transaction(() => {
      if (this.pantry().revision === revision) this.db.exec('UPDATE harvests SET seen=1 WHERE seen=0')
    })
  }
  editNote(id: string, note: string) {
    if (typeof id !== 'string' || id.length > 180 || typeof note !== 'string' || note.length > 600)
      return false
    let updated = false
    this.transaction(() => {
      updated = !!this.db
        .prepare('UPDATE reflections SET note=? WHERE run_id=? AND result IS NOT NULL')
        .run(note, id).changes
    })
    return updated
  }
  feed(count: number, revision: number, now = Date.now()) {
    let accepted = false
    this.transaction(() => {
      const before = this.pantry()
      if (!canFeed(before, count, revision)) return
      for (let i = stage(before.eaten) + 1; i <= stage(before.eaten + count); i++) {
        this.db.prepare('INSERT OR IGNORE INTO growth_dates VALUES(?,?,?)').run(i, now, day(now))
      }
      this.db
        .prepare('UPDATE garden SET berries=berries-?, eaten=eaten+?, revision=revision+1 WHERE id=1')
        .run(count, count)
      this.db.exec('UPDATE harvests SET seen=1 WHERE seen=0')
      this.progress(now)
      accepted = true
    })
    return accepted
  }
  private record({ run, session: s, now, end, before, restart, context }: Checkpoint) {
    const t = read(s, now)
    const previous = this.db.prepare('SELECT elapsed_ms FROM runs WHERE id=?').get(run.id)
    const bank = Number(previous?.elapsed_ms ?? 0)
    if (!restart && bank > t.totalElapsed) return 0
    const status = t.complete ? 'completed' : end ? 'ended' : 'active'
    const plan = JSON.stringify({ minutes: s.minutes, routine: s.routine, fromGarden: s.fromGarden })
    const write = this.db
      .prepare(`INSERT INTO runs(id,started_at,updated_at,plan,elapsed_ms,status) VALUES(?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at,elapsed_ms=excluded.elapsed_ms,
      plan=excluded.plan,status=excluded.status WHERE runs.status='active'`)
    const result = write.run(
      run.id,
      run.startedAt,
      now,
      plan,
      Math.min(t.totalDuration, t.totalElapsed),
      status,
    )
    if (!result.changes) return 0
    this.db
      .prepare(
        `INSERT INTO run_clock VALUES(?,?,?,0)
    ON CONFLICT(id) DO UPDATE SET end_offset=excluded.end_offset`,
      )
      .run(
        run.id,
        previous ? null : -new Date(run.startedAt).getTimezoneOffset(),
        status === 'active' ? null : -new Date(now).getTimezoneOffset(),
      )
    account(this.db, run.id, before ?? s, now, bank, !!restart, context)
    if (context && !this.disposable)
      this.db.prepare('INSERT OR IGNORE INTO run_partners VALUES(?,?)').run(run.id, context.partner)
    this.db
      .prepare('INSERT OR IGNORE INTO run_partners SELECT ?,partner FROM equipment WHERE id=1')
      .run(run.id)
    // Resolve every crossed boundary, including those missed during a late
    // callback. A finished phase is immutable across resets and restarts.
    const phases = s.routine?.phases ?? [{ kind: 'Focus', name: 'Timer', minutes: s.minutes }]
    const insert = this.db.prepare(
      'INSERT INTO phases VALUES(?,?,?,?,?,?,?) ON CONFLICT(run_id,ordinal) DO NOTHING',
    )
    for (let i = 0; i <= t.phaseIndex; i++) {
      const done = i < t.phaseIndex || t.complete
      if (!done && !end) break
      const p = phases[i],
        ms = s.mode ? 10000 : p.minutes * 60000
      insert.run(run.id, i, p.kind, p.name, ms, done ? ms : t.elapsed, done ? 'completed' : 'ended')
    }
    if (!t.complete) return 0
    // Only the transition into completed qualifies. Historical terminal
    // rows cannot pass the upsert above, even after a schema upgrade.
    const { amount, minutes, eligible } = harvest(s, this.pantry().minutes)
    completion(this.db, run.id, now, amount)
    if (!eligible) return 0
    this.db.prepare('INSERT INTO harvests VALUES(?,?,?,?)').run(run.id, eligible, amount, amount ? 0 : 1)
    studyTogether(this.db, run.id, eligible)
    this.db
      .prepare('UPDATE garden SET minutes=?, berries=berries+?,revision=revision+1 WHERE id=1')
      .run(minutes, amount)
    return amount
  }
  backup(kind: 'migration' | 'save' = 'save') {
    const folder = join(this.directory, 'backups')
    mkdirSync(folder, { recursive: true })
    const file = join(folder, kind + '-' + Date.now() + '-' + crypto.randomUUID() + '.sqlite')
    this.db.prepare('VACUUM INTO ?').run(file)
    const check = new DatabaseSync(file, { readOnly: true })
    try {
      if (check.prepare('PRAGMA quick_check').get()?.quick_check !== 'ok')
        throw Error('Backup verification failed')
    } finally {
      check.close()
    }
    if (kind === 'save') {
      this.dirty = false
      const files = readdirSync(folder)
        .filter((n) => /^save-\d+-[a-f0-9-]+\.sqlite$/.test(n))
        .sort()
      for (const old of files.slice(0, -3)) unlinkSync(join(folder, old))
    }
    return file
  }
  close() {
    try {
      if (this.dirty && !this.disposable) this.backup()
    } finally {
      this.db.close()
    }
  }
}
