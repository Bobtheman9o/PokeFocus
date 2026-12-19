import type { DatabaseSync } from 'node:sqlite'
import { day, monday, shift, weekday, activeTask, type Planner } from '../src/planner'
import { level, nickname, type Collection } from '../src/collection'
import type { Library } from '../src/routines'
import { stage } from '../src/rewards'
import { decorations } from '../src/environment'
import { goalOn, streaks } from './analytics'
import {
  badges,
  balance,
  avatars,
  backgrounds,
  borders,
  effects,
  pins,
  rank,
  generate,
  starters,
  defaultLook,
  weeklyGifts,
  dailyRules,
  weeklyRules,
  type TrainerState,
  type Profile,
  type Outfit,
  type Change,
  type Quest,
  type Objectives,
  type Notice,
  type ProgressQuest,
} from '../src/progression'

type Db = DatabaseSync
export const progressionSchema = `
 CREATE TABLE IF NOT EXISTS trainer(id INTEGER PRIMARY KEY CHECK(id=1),since TEXT NOT NULL,profile TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS outfit(id INTEGER PRIMARY KEY CHECK(id=1),data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS cosmetics(id TEXT PRIMARY KEY,source TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS xp_awards(source TEXT PRIMARY KEY,amount INTEGER NOT NULL CHECK(amount>0),date TEXT);
 CREATE TABLE IF NOT EXISTS quest_definitions(id TEXT PRIMARY KEY,data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS challenges(period TEXT NOT NULL,date TEXT NOT NULL,slot INTEGER NOT NULL,definition TEXT NOT NULL REFERENCES quest_definitions(id),data TEXT NOT NULL,PRIMARY KEY(period,date,slot), UNIQUE(period,date,definition));
 CREATE TABLE IF NOT EXISTS replacements(date TEXT PRIMARY KEY,removed TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS quest_completions(id TEXT PRIMARY KEY,date TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS bonus_berries(id TEXT PRIMARY KEY REFERENCES quest_completions(id),amount INTEGER NOT NULL CHECK(amount>0));
 CREATE TABLE IF NOT EXISTS trophies(id TEXT PRIMARY KEY,date TEXT);
 CREATE TABLE IF NOT EXISTS trainer_tasks(task TEXT PRIMARY KEY,date TEXT);
 CREATE TABLE IF NOT EXISTS trainer_notices(id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS trainer_prior(run_id TEXT,attempt INTEGER,from_ms INTEGER,old_ms INTEGER NOT NULL, PRIMARY KEY(run_id,attempt,from_ms));
 CREATE TABLE IF NOT EXISTS completed_study(run TEXT PRIMARY KEY,date TEXT NOT NULL,routine INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS trainer_focus(run TEXT,ordinal INTEGER,date TEXT NOT NULL,PRIMARY KEY(run,ordinal));
 CREATE INDEX IF NOT EXISTS completed_study_date ON completed_study(date);
`
export function prepareTrainer(db: Db, date: string) {
  db.exec('INSERT OR IGNORE INTO trainer_prior SELECT run_id,attempt,from_ms,ms FROM productive')
  db.prepare('INSERT OR IGNORE INTO trainer VALUES(1,?,?)').run(
    date,
    JSON.stringify({ name: 'Trainer', notify: true, widget: true }),
  )
  db.prepare('INSERT OR IGNORE INTO outfit VALUES(1,?)').run(JSON.stringify(defaultLook))
  for (const id of starters) db.prepare("INSERT OR IGNORE INTO cosmetics VALUES(?,'start')").run(id)
  for (const period of ['daily', 'weekly']) {
    for (const def of period === 'daily' ? dailyRules : weeklyRules) {
      const [metric, , , n, d] = def
      db.prepare('INSERT OR IGNORE INTO quest_definitions VALUES(?,?)').run(
        period + '-' + metric + '-' + n + '-' + d,
        JSON.stringify(def),
      )
    }
  }
}
const scalar = (db: Db, sql: string, ...args: string[]) =>
  Number(Object.values(db.prepare(sql).get(...args)!)[0])
const total = (db: Db) => scalar(db, 'SELECT coalesce(sum(amount),0) FROM xp_awards')
const owns = (db: Db) =>
  db
    .prepare('SELECT id FROM cosmetics')
    .all()
    .map((row) => String(row.id))
const json = <T>(db: Db, query: string): T => JSON.parse(String(Object.values(db.prepare(query).get()!)[0]))
const configuration = (p: Planner, book: Collection, library: Library, date: string): Objectives => {
  const tasks = p.tasks.filter(activeTask)
  const phases = library.routines.flatMap((r) => r.phases)
  return {
    goals: p.goals,
    weekly: p.weekly,
    subjects: p.subjects.filter((s) => !s.archived).length,
    tasks: tasks.length,
    friends: book.friends.length,
    top: tasks.some((t) => p.top[date]?.includes(t.id)),
    routine: phases.some((x) => x.kind !== 'Break'),
    review: phases.some((x) => x.kind === 'Review'),
    prep: phases.some((x) => x.kind === 'Preparation'),
  }
}
function periods(db: Db, date: string, p: Planner, book: Collection, library: Library) {
  const result: Quest[] = []
  for (const weekly of [false, true]) {
    const period = weekly ? 'weekly' : 'daily',
      start = weekly ? monday(date) : date
    const rows = db
      .prepare('SELECT data FROM challenges WHERE period=? AND date=? ORDER BY slot')
      .all(period, start)
    if (rows.length) result.push(...rows.map((r) => JSON.parse(String(r.data))))
    else {
      const quests = generate(date, weekly, configuration(p, book, library, date), [], owns(db))
      if (quests.length !== 3) throw Error('Missing objectives')
      quests.forEach((q, i) =>
        db
          .prepare('INSERT INTO challenges VALUES(?,?,?,?,?)')
          .run(period, start, i, period + '-' + q.id, JSON.stringify(q)),
      )
      result.push(...quests)
    }
  }
  return result
}
function counters(db: Db, p: Planner, from: string, to: string) {
  const rows = db
    .prepare(
      `SELECT local_date,kind,task_id,subject_id,partner,run_id,sum(ms-coalesce(old_ms,0)) ms
 FROM productive JOIN run_context USING(run_id) LEFT JOIN run_partners USING(run_id)
 LEFT JOIN trainer_prior USING(run_id,attempt,from_ms) WHERE ms>coalesce(old_ms,0) AND local_date BETWEEN ? AND ? GROUP BY local_date,run_id,kind`,
    )
    .all(from, to)
  const tasks = new Set(),
    subjects = new Set(),
    partners = new Map<string, number>(),
    runs = new Map<string, number>(),
    days = new Map<string, number>()
  let minutes = 0,
    focus = 0,
    review = 0,
    prep = 0,
    top = 0
  const add = (m: Map<string, number>, k: string, n: number) => m.set(k, (m.get(k) ?? 0) + n)
  for (const r of rows) {
    const n = Number(r.ms),
      date = String(r.local_date)
    minutes += n
    if (r.kind === 'Focus') focus += n
    if (r.kind === 'Review') review += n
    if (r.kind === 'Preparation') prep += n
    if (r.task_id) tasks.add(r.task_id)
    if (r.subject_id) subjects.add(r.subject_id)
    if (r.partner) add(partners, String(r.partner), n)
    if (r.task_id && p.top[date]?.includes(String(r.task_id))) top = 1
    add(runs, String(r.run_id), n)
    add(days, date, n)
  }
  const end = db
    .prepare('SELECT count(*) n,sum(routine) r FROM completed_study WHERE date BETWEEN ? AND ?')
    .get(from, to)!
  const done = scalar(db, 'SELECT count(*) FROM trainer_tasks WHERE date BETWEEN ? AND ?', from, to)
  const whole = (ms: number) => Math.floor(ms / balance.minute)
  const tally: Record<string, number> = {
    minutes: whole(minutes),
    goal: whole(minutes),
    focus: whole(focus),
    review: whole(review),
    prep: whole(prep),
    top,
    subjects: subjects.size,
    partners: partners.size,
    linked: tasks.size,
    tasks: done,
    longest: whole(Math.max(0, ...runs.values())),
    partnerMinutes: whole(Math.max(0, ...partners.values())),
    days: [...days.values()].filter((n) => whole(n) >= balance.activeMinutes).length,
    company: whole(Math.max(0, ...partners.values())),
    sessions: Number(end.n),
    routines: Number(end.r),
    focusDays: scalar(db, 'SELECT count(*) FROM trainer_focus WHERE date BETWEEN ? AND ?', from, to),
  }
  return tally
}
function lifetime(db: Db, p: Planner, book: Collection, date: string, decorMinutes: number) {
  const amounts = db
    .prepare(
      `SELECT sum(ms) ms,sum(CASE WHEN kind='Focus' THEN ms ELSE 0 END) focus,sum(CASE WHEN kind='Review' THEN ms ELSE 0 END) review,
 count(distinct nullif(subject_id,'')) subjects,count(distinct partner) partners FROM productive JOIN run_context USING(run_id) LEFT JOIN run_partners USING(run_id)`,
    )
    .get()!
  const end = db
    .prepare(
      `SELECT count(*) sessions,sum(json_extract(plan,'$.routine') IS NOT NULL) routines FROM runs
  WHERE status='completed' AND EXISTS (SELECT 1 FROM phases WHERE run_id=runs.id AND status='completed' AND kind<>'Break' AND elapsed_ms>0)`,
    )
    .get()!
  const ms = Number(amounts.ms),
    whole = (v: unknown) => Math.floor(Number(v) / balance.minute)
  const history = db
    .prepare('SELECT * FROM goal_history ORDER BY date')
    .all()
    .map((r) => ({
      date: String(r.date),
      values: JSON.parse(String(r.targets)),
      weekly: r.weekly === null ? null : Number(r.weekly),
    }))
  const log = []
  const dates = Object.keys(p.daily).sort()
  for (let i = 0; i < dates.length && dates[i] <= date; i++) {
    const d = dates[i]
    log.push({ date: d, goal: goalOn(history, d), ms: p.daily[d] })
    // One non-rest gap breaks the streak. Skip the rest of that gap.
    for (let next = shift(d, 1); next < (dates[i + 1] ?? date) && next < date; next = shift(next, 1)) {
      const goal = goalOn(history, next)
      if (goal !== 0) {
        log.push({ date: next, goal, ms: 0 })
        break
      }
    }
  }
  const eaten = scalar(db, 'SELECT eaten FROM garden')
  const metrics: Record<string, number> = {
    ...streaks(log, date),
    minutes: whole(ms),
    focus: whole(amounts.focus),
    review: whole(amounts.review),
    subjects: Number(amounts.subjects),
    partners: Number(amounts.partners),
    days: dates.filter((d) => p.daily[d] >= balance.activeMinutes * balance.minute).length,
    sessions: Number(end.sessions),
    routines: Number(end.routines),
    tasks: scalar(db, 'SELECT count(*) FROM trainer_tasks'),
    eaten,
    size: stage(eaten) + 1,
    decor: decorations.filter((d) => d.hours * 60 <= decorMinutes).length,
    friends: book.friends.length,
    bond: Math.max(...book.friends.map((f) => level(f.minutes))),
    closest: book.friends.filter((f) => level(f.minutes) === 5).length,
  }
  return { ms, metrics }
}
export type Inputs = { plan: Planner; book: Collection; library: Library; decor: number }
export function reconcile(
  db: Db,
  inputs: Inputs,
  date: string,
  options: {
    migration?: boolean
    run?: string
    finish?: string
    demoMetrics?: Record<string, number>
    demoQuest?: boolean
    demoBonus?: number
  } = {},
): TrainerState {
  const { plan: p, book, library, decor } = inputs
  const profile = json<Profile>(db, 'SELECT profile FROM trainer')
  const look = json<Outfit>(db, 'SELECT data FROM outfit')
  const since = String(db.prepare('SELECT since FROM trainer').get()!.since)
  const before = total(db),
    rewards: Notice['rewards'] = []
  const award = (source: string, n: number, stamp: string | null) => {
    if (n > 0) db.prepare('INSERT INTO xp_awards VALUES(?,?,?)').run(source, n, stamp)
  }
  const historical = !!options.migration
  if (options.demoMetrics && options.demoBonus) award('demo:' + before, options.demoBonus, date)
  const taskReceipt = db.prepare('INSERT OR IGNORE INTO trainer_tasks VALUES(?,?)')
  for (const t of p.tasks) {
    if (t.completed !== null && (p.actual[t.id] ?? 0) > 0 && t.status === 'Completed') {
      taskReceipt.run(t.id, historical ? null : day(t.completed))
    }
  }
  const { ms, metrics } = lifetime(db, p, book, date, decor)
  Object.assign(metrics, options.demoMetrics)
  const paid = scalar(db, "SELECT coalesce(sum(amount),0) FROM xp_awards WHERE source LIKE 'study:%'")
  const due = metrics.minutes - paid
  if (due > 0) award('study:' + metrics.minutes, due, historical ? null : date)
  const unlocked: Record<string, string> = {}
  for (const r of db.prepare('SELECT * FROM trophies').all())
    unlocked[String(r.id)] = String(r.date ?? 'Earlier study')
  for (const b of badges) {
    if (unlocked[b.id] || (metrics[b.metric] ?? 0) < b.target) continue
    const stamp = historical ? null : date
    db.prepare('INSERT INTO trophies VALUES(?,?)').run(b.id, stamp)
    unlocked[b.id] = stamp ?? 'Earlier study'
    award('badge:' + b.id, b.xp, stamp)
    rewards.push({ run: options.run, title: b.name, badge: b.id, xp: b.xp, berry: 0 })
  }
  const dates = new Set<string>()
  if (options.run) {
    // A delayed callback can cross midnight or the Monday boundary.
    for (const r of db
      .prepare(
        'SELECT DISTINCT local_date FROM productive WHERE run_id=? AND local_date>=? AND local_date<? ORDER BY local_date',
      )
      .all(options.run, since, date))
      dates.add(String(r.local_date))
    db.prepare(
      `INSERT OR IGNORE INTO trainer_focus
    SELECT p.run_id,p.ordinal,p.local_date FROM productive p JOIN phases f USING(run_id,ordinal)
    LEFT JOIN trainer_prior USING(run_id,attempt,from_ms)
    WHERE p.run_id=? AND p.kind='Focus' AND f.status='completed' AND p.ms>coalesce(old_ms,0)
    ORDER BY p.attempt DESC,p.from_ms DESC`,
    ).run(options.run)
    if (options.finish) {
      dates.add(options.finish)
      db.prepare(
        `INSERT OR IGNORE INTO completed_study
     SELECT id,?,json_extract(plan,'$.routine') IS NOT NULL FROM runs
     WHERE id=? AND status='completed' AND EXISTS (SELECT 1 FROM productive LEFT JOIN trainer_prior USING(run_id,attempt,from_ms) WHERE run_id=id AND ms>coalesce(old_ms,0))`,
      ).run(options.finish, options.run)
    }
  }
  dates.add(date)
  const quests: ProgressQuest[] = []
  for (const d of dates) {
    if (d < since) continue
    const list = periods(db, d, p, book, library)
    const dayCounts = counters(db, p, d, d),
      weekCounts = counters(db, p, monday(d), shift(monday(d), 6))
    for (const q of list) {
      const key = q.period + ':' + q.date + ':' + q.id
      const count = options.demoQuest
        ? q.target
        : ((q.period === 'daily' ? dayCounts : weekCounts)[q.metric] ?? 0)
      let complete = !!db.prepare('SELECT 1 FROM quest_completions WHERE id=?').get(key)
      if (!complete && count >= q.target && !historical) {
        db.prepare('INSERT INTO quest_completions VALUES(?,?)').run(key, d)
        const { xp, berries } = balance[q.period]
        award(key, xp, d)
        db.prepare('INSERT INTO bonus_berries VALUES(?,?)').run(key, berries)
        db.prepare('UPDATE garden SET berries=berries+?,revision=revision+1 WHERE id=1').run(berries)
        let gift = q.gift
        if (gift) {
          if (owns(db).includes(gift)) gift = weeklyGifts.find((x) => !owns(db).includes(x))
          if (gift) db.prepare('INSERT INTO cosmetics VALUES(?,?)').run(gift, key)
        }
        if (profile.notify && (q.period === 'weekly' || p.goals[weekday(d)] !== 0))
          rewards.push({ run: options.run, title: q.label, berry: berries, xp, gift })
        complete = true
      }
      if (d === date) quests.push({ ...q, count: complete ? q.target : count, complete })
    }
  }
  const xp = total(db)
  if (!historical && (rewards.length || rank(xp) > rank(before)))
    db.prepare('INSERT INTO trainer_notices(data) VALUES(?)').run(JSON.stringify({ before, xp, rewards }))
  const pending = db.prepare('SELECT * FROM trainer_notices ORDER BY id').all()
  let notice: Notice | undefined
  for (const row of pending) {
    const item: Notice = JSON.parse(String(row.data))
    if (!notice) notice = { ...item, id: Number(row.id) }
    else {
      notice.id = Number(row.id)
      notice.xp = item.xp
      notice.rewards.push(...item.rewards)
    }
  }
  if (notice) notice.xp = xp
  const favourite = [...book.friends].sort(
    (a, b) => Number(b.favourite) - Number(a.favourite) || b.minutes - a.minutes,
  )[0].id
  return {
    profile,
    look,
    date,
    xp,
    ms: options.demoMetrics ? metrics.minutes * balance.minute : ms,
    metrics,
    quests,
    unlocked,
    notice,
    favourite,
    equipped: book.equipped,
    owned: owns(db),
    rest: p.goals[weekday(date)] === 0,
    replaced: !!db.prepare('SELECT 1 FROM replacements WHERE date=?').get(date),
  }
}
export function changeTrainer(db: Db, inputs: Inputs, date: string, edit: Change) {
  if (edit.op === 'seen' && Number.isSafeInteger(edit.id))
    db.prepare('DELETE FROM trainer_notices WHERE id<=?').run(edit.id)
  if (edit.op === 'profile') {
    const v = edit.value,
      name = v && nickname(v.name)
    if (!name || typeof v.notify !== 'boolean' || typeof v.widget !== 'boolean') return
    db.prepare('UPDATE trainer SET profile=?').run(
      JSON.stringify({ name, notify: v.notify, widget: v.widget }),
    )
  }
  if (edit.op === 'look') {
    const v = edit.value,
      owned = owns(db)
    if (
      !v ||
      !avatars.includes(v.avatar) ||
      !backgrounds.includes(v.background) ||
      !borders.includes(v.border) ||
      !effects.includes(v.effect) ||
      !pins.includes(v.pin) ||
      ![v.background, v.border, v.effect, v.pin].every((id) => owned.includes(id)) ||
      !Array.isArray(v.showcase) ||
      v.showcase.length > 3 ||
      new Set(v.showcase).size !== v.showcase.length ||
      !v.showcase.every(
        (id) => typeof id === 'string' && db.prepare('SELECT id FROM trophies WHERE id=?').get(id),
      )
    )
      return
    const { avatar, background, border, effect, pin, showcase } = v
    db.prepare('UPDATE outfit SET data=?').run(
      JSON.stringify({ avatar, background, border, effect, pin, showcase }),
    )
  }
  if (edit.op === 'replace' && edit.date === date && typeof edit.id === 'string') {
    const { plan, book, library } = inputs
    const list = periods(db, date, plan, book, library).filter((q) => q.period === 'daily')
    const index = list.findIndex((q) => q.id === edit.id)
    if (
      index < 0 ||
      db.prepare('SELECT 1 FROM quest_completions WHERE id=?').get('daily:' + date + ':' + edit.id)
    )
      return
    const ctx = configuration(plan, book, library, date)
    const alternatives = generate(date, false, ctx, list)
    const replacement =
      alternatives[0] ??
      generate(
        date,
        false,
        ctx,
        list.filter((q) => q.id !== edit.id),
      ).find((q) => q.label !== list[index].label)
    if (
      !replacement ||
      !db.prepare('INSERT OR IGNORE INTO replacements VALUES(?,?)').run(date, edit.id).changes
    )
      return
    db.prepare("UPDATE challenges SET definition=?,data=? WHERE period='daily' AND date=? AND slot=?").run(
      'daily-' + replacement.id,
      JSON.stringify(replacement),
      date,
      index,
    )
  }
}
