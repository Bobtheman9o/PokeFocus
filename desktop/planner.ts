import type { DatabaseSync } from 'node:sqlite'
import { randomUUID as uid } from 'node:crypto'
import {
  day,
  shift,
  validDay,
  recurs,
  blankSubject,
  blankTask,
  icons,
  subjects,
  priorities,
  statuses,
  repeats,
  outcomes,
  activeTask,
  type SubjectFields,
  type TaskFields,
  type Task,
  type JournalEdit,
  type Planner,
  type Context,
  type PlanData,
  type Focus,
} from '../src/planner'
import { read, type Session } from '../src/session'
import { validMinutes, type Library } from '../src/routines'

export const planningSchema = `
 CREATE TABLE IF NOT EXISTS planner (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS subjects (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tasks (id TEXT PRIMARY KEY, position INTEGER NOT NULL, series TEXT, occurrence TEXT, data TEXT NOT NULL, UNIQUE(series,occurrence));
 CREATE TABLE IF NOT EXISTS run_context (run_id TEXT PRIMARY KEY REFERENCES runs(id), task_id TEXT NOT NULL,subject_id TEXT NOT NULL, context TEXT NOT NULL, attempt INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS productive (run_id TEXT NOT NULL REFERENCES run_context(run_id),attempt INTEGER NOT NULL,from_ms INTEGER NOT NULL,ordinal INTEGER NOT NULL,kind TEXT NOT NULL,started_at INTEGER NOT NULL,local_date TEXT NOT NULL,offset_min INTEGER NOT NULL,ms INTEGER NOT NULL CHECK(ms>0),PRIMARY KEY(run_id,attempt,from_ms));
 CREATE INDEX IF NOT EXISTS productive_date ON productive(local_date);
 CREATE TABLE IF NOT EXISTS reflections (run_id TEXT PRIMARY KEY REFERENCES run_context(run_id),ended_at INTEGER NOT NULL,berries INTEGER NOT NULL,result TEXT,note TEXT);
`
const str = (v: unknown, n = 120) => typeof v === 'string' && v.length <= n
const subjectOK = (s: SubjectFields) =>
  s &&
  str(s.name, 80) &&
  s.name.trim() &&
  str(s.short, 22) &&
  str(s.level, 50) &&
  str(s.colour, 7) &&
  /^#[0-9a-f]{6}$/i.test(s.colour) &&
  icons.includes(s.icon) &&
  str(s.routine) &&
  str(s.partner)
const taskOK = (t: TaskFields) =>
  t &&
  str(t.title, 180) &&
  t.title.trim() &&
  str(t.description, 2400) &&
  str(t.subject) &&
  str(t.routine) &&
  Number.isInteger(t.estimate) &&
  t.estimate >= 0 &&
  t.estimate <= 100000 &&
  priorities.includes(t.priority) &&
  statuses.includes(t.status) &&
  repeats.includes(t.repeat) &&
  [t.scheduled, t.due].every((x) => x === '' || validDay(x)) &&
  (t.time === '' || (t.due && str(t.time, 5) && /^([01]\d|2[0-3]):[0-5]\d$/.test(t.time))) &&
  Array.isArray(t.days) &&
  t.days.length <= 7 &&
  t.days.every((n) => Number.isInteger(n) && n >= 0 && n <= 6) &&
  (t.repeat !== 'Custom' || !!t.days.length) &&
  Array.isArray(t.subtasks) &&
  t.subtasks.length <= 100 &&
  t.subtasks.every((a) => a && str(a.title, 180) && a.title.trim() && typeof a.done === 'boolean')
function fields<T extends object>(template: T, v: T): T {
  return Object.fromEntries(Object.keys(template).map((k) => [k, v[k as keyof T]])) as T
}
function load(db: DatabaseSync): PlanData {
  const prefs = db.prepare('SELECT data FROM planner').get()
  const rows = (sql: string) =>
    db
      .prepare(sql)
      .all()
      .map((row) => JSON.parse(String(row.data)))
  return {
    goals: [120, 120, 120, 120, 120, 180, 180],
    top: {},
    privateTitles: false,
    through: '',
    ...(prefs ? JSON.parse(String(prefs.data)) : {}),
    subjects: rows('SELECT data FROM subjects ORDER BY position'),
    tasks: rows('SELECT data FROM tasks ORDER BY position'),
  }
}
function store(db: DatabaseSync, p: PlanData) {
  const { tasks, subjects, ...prefs } = p
  db.prepare('INSERT OR REPLACE INTO planner VALUES(1,?)').run(JSON.stringify(prefs))
  const subject = db.prepare('INSERT OR REPLACE INTO subjects VALUES(?,?,?)')
  subjects.forEach((s, i) => subject.run(s.id, i, JSON.stringify(s)))
  const task = db.prepare(
    'INSERT INTO tasks VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,position=excluded.position,series=excluded.series,occurrence=excluded.occurrence',
  )
  tasks.forEach((t, i) => task.run(t.id, i, t.series || null, t.occurrence || null, JSON.stringify(t)))
}
export function readPlanner(db: DatabaseSync): Planner {
  const p = load(db),
    daily: Record<string, number> = {},
    actual: Record<string, number> = {}
  for (const r of db
    .prepare(
      'SELECT local_date,task_id,subject_id,sum(ms) total FROM productive JOIN run_context USING(run_id) GROUP BY local_date,task_id,subject_id',
    )
    .all()) {
    const d = String(r.local_date),
      n = Number(r.total)
    daily[d] = (daily[d] ?? 0) + n
    for (const id of [r.task_id, r.subject_id]) if (id) actual[String(id)] = (actual[String(id)] ?? 0) + n
  }
  const reflections = db
    .prepare(
      `SELECT run_id,ended_at,context,berries,coalesce(sum(ms),0) total FROM reflections JOIN run_context USING(run_id) LEFT JOIN productive USING(run_id) WHERE result IS NULL GROUP BY run_id ORDER BY ended_at DESC`,
    )
    .all()
    .map((r) => ({
      run: String(r.run_id),
      context: JSON.parse(String(r.context)),
      berries: Number(r.berries),
      ended: Number(r.ended_at),
      ms: Number(r.total),
    }))
  return { ...p, tasks: p.tasks.filter((t) => !t.deleted), daily, actual, reflections }
}
export function contextFor(p: Planner, f: Focus, library: Library, owned: string[]): Context | undefined {
  if (
    !f ||
    !validMinutes(f.minutes) ||
    !owned.includes(f.partner) ||
    (f.routine !== '' && !library.routines.some((r) => r.id === f.routine))
  )
    return
  const t = p.tasks.find((t) => t.id === f.task),
    s = p.subjects.find((s) => s.id === f.subject)
  if (
    (!t && !s) ||
    (f.task !== '' && !t) ||
    (f.subject !== '' && !s) ||
    (t && t.subject !== f.subject) ||
    (s?.archived && !t) ||
    t?.status === 'Archived'
  )
    return
  return {
    task: f.task,
    title: t?.title ?? '',
    subject: f.subject,
    name: s?.name ?? '',
    colour: s?.colour ?? '',
    estimate: t?.estimate ?? 0,
    partner: f.partner,
  }
}
function add(p: PlanData, f: TaskFields, now: number) {
  const id = uid()
  const task: Task = {
    ...fields(blankTask(), f),
    title: f.title.trim(),
    created: now,
    completed: f.status === 'Completed' ? now : null,
    series: '',
    occurrence: '',
    id,
    edited: true,
    deleted: false,
    subtasks: f.subtasks.map((a) => ({ title: a.title.trim(), done: a.done })),
  }
  if (f.repeat !== 'Never') {
    task.series = id
    task.occurrence = task.scheduled || day(now)
    task.scheduled = task.occurrence
  }
  p.tasks.push(task)
  return task
}
function finish(t: Task, now: number) {
  t.status = 'Completed'
  t.completed ??= now
  t.edited = true
}
function expand(p: PlanData, now: number) {
  const today = day(now),
    through = shift(today, 42)
  if (p.through < through) p.through = through
  for (const root of p.tasks.filter((t) => t.id === t.series)) {
    // Moving the first item is a scheduling choice, not a series-wide shift.
    const anchor = { ...root, scheduled: root.occurrence }
    const existing = new Map(p.tasks.filter((t) => t.series === root.id).map((t) => [t.occurrence, t]))
    const enabled = root.repeat !== 'Never' && !root.deleted && root.status !== 'Archived'
    for (const t of existing.values()) {
      if (t === root || t.edited || t.occurrence < today) continue
      if (!enabled || t.occurrence <= anchor.scheduled || !recurs(anchor, t.occurrence)) t.deleted = true
    }
    if (!enabled) continue
    const offset = root.due
      ? Math.round((Date.parse(root.due) - Date.parse(anchor.scheduled)) / 86400000)
      : 0
    const initial = shift(anchor.scheduled, 1)
    for (let d = initial < today ? today : initial; d <= p.through; d = shift(d, 1)) {
      if (!recurs(anchor, d)) continue
      const old = existing.get(d)
      if (old?.edited) continue
      const item = {
        ...root,
        scheduled: d,
        due: root.due ? shift(d, offset) : '',
        id: old?.id ?? uid(),
        occurrence: d,
        completed: null,
        status: 'To do' as const,
        created: old?.created ?? now,
        edited: false,
        subtasks: root.subtasks.map((a) => ({ ...a, done: false })),
      }
      if (old) Object.assign(old, item)
      else p.tasks.push(item)
    }
  }
}
export function changePlan(db: DatabaseSync, e: JournalEdit, now: number, owned: string[]) {
  if (!e || typeof e !== 'object') return
  const p = load(db),
    task = (id: string) => p.tasks.find((t) => !t.deleted && t.id === id),
    subject = (id: string) => p.subjects.find((t) => t.id === id)
  const t = 'id' in e ? task(e.id) : undefined
  switch (e.op) {
    case 'subject': {
      const f = e.fields
      if (!subjectOK(f) || (f.partner && !owned.includes(f.partner))) return
      const values = { ...fields(blankSubject(), f), name: f.name.trim() }
      const s = subject(e.id)
      if (s) Object.assign(s, values)
      else if (e.id === '') p.subjects.push({ ...values, id: uid(), archived: false })
      break
    }
    case 'archiveSubject': {
      const s = subject(e.id)
      if (s) s.archived = !s.archived
      break
    }
    case 'template':
      subjects.forEach((name, i) => {
        if (!p.subjects.some((s) => s.name === name))
          p.subjects.push({
            ...blankSubject(i),
            name,
            id: uid(),
            icon: icons[[1, 2, 3, 7, 0, 6, 9, 5, 8, 4][i]],
            archived: false,
          })
      })
      break
    case 'quick':
    case 'task': {
      const f =
        e.op === 'quick' ? { ...blankTask(e.title, e.scheduled), subject: e.subject ?? '' } : e.fields
      if (!taskOK(f) || (f.subject && !subject(f.subject))) return
      if (e.op === 'quick' || e.id === '') add(p, f, now)
      else if (t) {
        Object.assign(t, fields(blankTask(), f), {
          title: f.title.trim(),
          edited: true,
          subtasks: f.subtasks.map((a) => ({ title: a.title.trim(), done: a.done })),
        })
        if (f.status === 'Completed') finish(t, now)
        else if (f.status !== 'Archived') t.completed = null
        if (t.repeat !== 'Never' && !t.series) {
          t.series = t.id
          t.occurrence = t.scheduled || day(now)
        }
        if (t.series === t.id && !t.scheduled) t.scheduled = t.occurrence
      }
      break
    }
    case 'toggle':
      if (!t) return
      if (t.status === 'Completed') {
        t.status = 'To do'
        t.completed = null
      } else finish(t, now)
      break
    case 'duplicate':
      if (t)
        add(
          p,
          {
            ...t,
            title: (t.title + ' (copy)').slice(0, 180),
            status: 'To do',
            repeat: 'Never',
            subtasks: t.subtasks.map((a) => ({ ...a, done: false })),
          },
          now,
        )
      break
    case 'delete':
    case 'archive':
      if (!t) return
      if (e.op === 'delete') t.deleted = true
      else t.status = t.status === 'Archived' ? (t.completed === null ? 'To do' : 'Completed') : 'Archived'
      t.edited = true
      break
    case 'goals':
      if (
        !Array.isArray(e.values) ||
        e.values.length !== 7 ||
        !e.values.every((n) => Number.isInteger(n) && n >= 0 && n <= 1440)
      )
        return
      if (e.weekly !== undefined) {
        if (e.weekly !== null && (!Number.isInteger(e.weekly) || e.weekly < 0 || e.weekly > 10080)) return
        p.weekly = e.weekly
      }
      p.goals = e.values
      db.prepare('INSERT OR REPLACE INTO goal_history VALUES(?,?,?)').run(
        day(now),
        JSON.stringify(p.goals),
        p.weekly ?? null,
      )
      break
    case 'privacy':
      if (typeof e.hide !== 'boolean') return
      p.privateTitles = e.hide
      break
    case 'pin': {
      if (!t || !validDay(e.date)) return
      const ids = (p.top[e.date] ??= [])
      if (ids.includes(t.id)) ids.splice(ids.indexOf(t.id), 1)
      else if (ids.length < 3) ids.push(t.id)
      break
    }
    case 'move': {
      if (!validDay(e.date) || ![-1, 1].includes(e.offset) || !['subject', 'task', 'top'].includes(e.kind))
        return
      const cmd = e
      function move<T>(a: T[], id: (item: T) => string) {
        const i = a.findIndex((v) => id(v) === cmd.id),
          j = cmd.other ? a.findIndex((v) => id(v) === cmd.other) : i + cmd.offset
        if (i >= 0 && j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]]
      }
      if (e.kind === 'subject') move(p.subjects, (x) => x.id)
      else if (e.kind === 'task') move(p.tasks, (x) => x.id)
      else move(p.top[e.date] ?? [], (x) => x)
      break
    }
    case 'schedule':
      if (!Array.isArray(e.ids) || !e.ids.every((id) => str(id)) || !validDay(e.date)) return
      for (const t of p.tasks)
        if (activeTask(t) && e.ids.includes(t.id)) {
          t.scheduled = e.date
          t.edited = true
        }
      break
    case 'through':
      if (!validDay(e.date) || e.date > shift(day(now), 740) || p.through >= e.date) return
      p.through = e.date
      break
    case 'reflect': {
      if (!outcomes.includes(e.result) || !str(e.note, 600) || !str(e.run)) return
      const r = db
        .prepare('UPDATE reflections SET result=?,note=? WHERE run_id=? AND result IS NULL')
        .run(e.result, e.note, e.run)
      if (!r.changes) return
      const target = task(
        String(db.prepare('SELECT task_id FROM run_context WHERE run_id=?').get(e.run)?.task_id),
      )
      if (target && e.result === outcomes[0]) finish(target, now)
      break
    }
    default:
      return
  }
  expand(p, now)
  for (const d in p.top) p.top[d] = p.top[d].filter((id) => task(id)?.status !== 'Archived' && !!task(id))
  store(db, p)
}
// A delayed checkpoint can span a daylight-saving boundary. Store a stable
// UTC offset per span so a repeated local hour can be reconstructed later.
function localSpan(stamp: number, remaining: number) {
  const midnight = new Date(stamp)
  midnight.setHours(24, 0, 0, 0)
  const offset = -new Date(stamp).getTimezoneOffset()
  let ms = Math.min(remaining, midnight.getTime() - stamp)
  if (!(ms > 0)) throw Error('Invalid clock interval')
  if (-new Date(stamp + ms - 1).getTimezoneOffset() !== offset) {
    let low = 1
    while (low < ms) {
      const mid = Math.floor((ms + low) / 2)
      if (-new Date(stamp + mid).getTimezoneOffset() === offset) low = mid + 1
      else ms = mid
    }
  }
  return { ms, offset }
}
// Elapsed coordinates are unique within each attempt. A restart banks the
// old interval before rewinding and gives subsequent work a new attempt.
export function account(
  db: DatabaseSync,
  id: string,
  s: Session,
  now: number,
  prior: number,
  reset: boolean,
  context?: Context,
) {
  const ctx = context ?? { task: '', subject: '' }
  const began = db
    .prepare('INSERT OR IGNORE INTO run_context(run_id,task_id,subject_id,context) VALUES (?,?,?,?)')
    .run(id, ctx.task, ctx.subject, JSON.stringify(ctx))
  if (began.changes && ctx.task) {
    const p = load(db),
      t = p.tasks.find((t) => t.id === ctx.task)
    if (t && activeTask(t)) {
      t.status = 'In progress'
      t.edited = true
      store(db, p)
    }
  }
  const { attempt } = db.prepare('SELECT attempt FROM run_context WHERE run_id=?').get(id)!
  if (s.since !== null) {
    const t = read(s, now),
      limit = Math.min(t.totalElapsed, t.totalDuration)
    // Extend a contiguous span in place instead of adding a row every five seconds.
    const extend = db.prepare(`UPDATE productive SET ms=ms+? WHERE run_id=? AND attempt=? AND ordinal=?
 AND local_date=? AND offset_min=? AND from_ms+ms=? AND started_at+ms=?`)
    const add = db.prepare('INSERT INTO productive VALUES(?,?,?,?,?,?,?,?,?)')
    let start = 0
    for (const [i, p] of (s.routine?.phases ?? [{ kind: 'Focus', minutes: s.minutes }]).entries()) {
      const end = start + (s.mode ? 10000 : p.minutes * 60000)
      if (p.kind !== 'Break') {
        let pos = Math.max(prior, start, s.bank)
        while (pos < Math.min(end, limit)) {
          const stamp = s.since + pos - s.bank
          const { ms: n, offset } = localSpan(stamp, Math.min(end, limit) - pos),
            date = day(stamp)
          if (!extend.run(n, id, attempt, i, date, offset, pos, stamp).changes)
            add.run(id, attempt, pos, i, p.kind, stamp, date, offset, n)
          pos += n
        }
      }
      start = end
    }
  }
  if (reset) db.prepare('UPDATE run_context SET attempt=attempt+1 WHERE run_id=?').run(id)
}
export function completion(db: DatabaseSync, id: string, now: number, berries: number) {
  db.prepare(
    "INSERT OR IGNORE INTO reflections(run_id,ended_at,berries) SELECT run_id,?,? FROM run_context WHERE run_id=? AND task_id<>''",
  ).run(now, berries, id)
}
export function samplePlanner(db: DatabaseSync, now: number) {
  if (process.env.POKEFOCUS_PACKAGE === 'yes') throw Error('Demo unavailable')
  const d = day(now),
    p = load(db)
  for (const [i, name] of [
    'Physics SL',
    'Mathematics AA SL',
    'TOK',
    'French B',
    'Psychology HL',
    'English',
  ].entries())
    p.subjects.push({
      ...blankSubject(i),
      name,
      id: uid(),
      archived: false,
      icon: icons[[2, 1, 0, 6, 3, 5][i]],
      colour: ['#4579b8', '#37876b', '#a86344', '#9161b2', '#c0567b', '#8b7529'][i],
    })
  const items: [string, number, number, number | null, number, Task['priority']][] = [
    ['Revise momentum and collisions', 0, 45, 0, 1, 'High'],
    ['Finish TOK counterclaim', 2, 35, 0, 0, 'Urgent'],
    ['Practise differentiation', 1, 40, 0, 3, 'Medium'],
    ['Analyse Physics IA uncertainties', 0, 30, -1, -1, 'High'],
    ['French vocabulary practice', 3, 15, 0, 0, 'Low'],
    ['Revise PTSD', 4, 30, null, 6, 'Medium'],
    ['Annotate the opening scene', 5, 25, 0, 1, 'Medium'],
    ['Review the chain rule', 1, 30, 1, 4, 'Medium'],
    ['Check the experiment write-up', 0, 40, 2, 5, 'High'],
    ['Plan oral commentary', 5, 60, 5, 8, 'Medium'],
  ]
  for (const [i, [title, index, estimate, schedule, due, priority]] of items.entries()) {
    const t = add(
      p,
      {
        ...blankTask(title, schedule === null ? '' : shift(d, schedule)),
        estimate,
        subject: p.subjects[index].id,
        due: shift(d, due),
        priority,
        repeat: i === 4 ? 'Weekdays' : 'Never',
      },
      now,
    )
    if (i === 0) {
      t.description = 'Review the worked examples, then try the exam questions.'
      t.subtasks = [
        { title: 'Draw momentum diagrams', done: true },
        { title: 'Solve practice questions', done: false },
      ]
      t.status = 'In progress'
    }
    if (i === 6) finish(t, now)
    if (i === 0 || i === 6) {
      const n = i === 0 ? 15 : 25,
        id = uid()
      db.prepare("INSERT INTO runs VALUES(?,?,?,'{}',?,'ended')").run(id, now - n * 60000, now, n * 60000)
      db.prepare('INSERT INTO run_context VALUES(?,?,?,?,0)').run(id, t.id, t.subject, '{}')
      db.prepare("INSERT INTO productive VALUES(?,0,0,0,'Focus',?,?,?,?)").run(
        id,
        now - n * 60000,
        d,
        -new Date(now).getTimezoneOffset(),
        n * 60000,
      )
    }
  }
  p.top[d] = p.tasks.slice(0, 3).map((t) => t.id)
  expand(p, now)
  store(db, p)
}
