import type { DatabaseSync } from 'node:sqlite'
import { day, activeTask, type Task } from '../src/planner'
import { minute, wall, type Book, type Entry } from '../src/statistics'
import { loadCollection } from './collection'
import type { Routine } from '../src/routines'

// Starts and ends recorded before v7 have a UTC timestamp but no explicit offset.
// Prefer the original span offset at that instant, then use the local zone.
function stamp(ms: number, offset: number | null) {
  return offset === null ? day(ms) : new Date(ms + offset * minute).toISOString().slice(0, 10)
}
export function readBook(db: DatabaseSync, now: number): Book {
  const rows = (sql: string) => db.prepare(sql).all() as Record<string, any>[]
  const goals = rows('SELECT * FROM goal_history ORDER BY date').map((r) => ({
    date: r.date,
    values: JSON.parse(r.targets),
    weekly: r.weekly,
  }))
  const friends = loadCollection(db)
  const garden = rows('SELECT berries,eaten FROM garden')[0]
  const entries: Entry[] = [],
    index = new Map<string, Entry>()
  const oldClocks = new Map<string, { start: number | null; end: number | null }>()
  let tracking = goals[0]?.date ?? day(now)
  // One-to-one receipts only. Read each of the two one-to-many tables independently.
  for (const row of rows(`SELECT r.*,c.context,c.attempt,c.subject_id,c.task_id,k.start_offset,k.end_offset,k.partial,
 p.partner,h.amount,h.eligible,f.result,f.note
 FROM runs r LEFT JOIN run_context c ON c.run_id=r.id LEFT JOIN run_clock k ON k.id=r.id
 LEFT JOIN harvests h ON h.run_id=r.id LEFT JOIN run_partners p ON p.run_id=r.id
 LEFT JOIN reflections f ON f.run_id=r.id ORDER BY r.started_at DESC,r.id`)) {
    const plan = JSON.parse(row.plan),
      routine: Routine | null = plan.routine
    const ctx = JSON.parse(row.context ?? '{}')
    const e: Entry = {
      id: row.id,
      date: stamp(row.started_at, row.start_offset),
      start: wall(row.started_at, row.start_offset ?? undefined),
      endDay: row.status === 'active' ? '' : stamp(row.updated_at, row.end_offset),
      end: wall(row.updated_at, row.end_offset ?? undefined),
      elapsed: row.elapsed_ms,
      subject: row.subject_id || '_',
      name: ctx.name || '',
      task: row.task_id || '_',
      title: ctx.title || '',
      routine: routine?.id || '_',
      plan: routine?.name || 'Single timer',
      partner: row.partner || '_',
      status: row.status === 'ended' ? 'Interrupted' : row.status === 'completed' ? 'Completed' : 'Active',
      legacy: row.context === null,
      partial: !!row.partial,
      attempt: row.attempt ?? 0,
      spans: [],
      phases: (routine?.phases ?? [{ kind: 'Focus', name: 'Timer', minutes: plan.minutes }]).map((x) => ({
        kind: x.kind,
        name: x.name,
        planned: x.minutes * minute,
        elapsed: 0,
        status: 'Unrecorded',
      })),
      berries: row.amount,
      eligible: row.eligible,
      result: row.result ?? '',
      note: row.note ?? '',
      editable: row.result !== null,
    }
    if (row.start_offset === null || row.end_offset === null)
      oldClocks.set(e.id, {
        start: row.start_offset === null ? row.started_at : null,
        end: row.end_offset === null ? row.updated_at : null,
      })
    entries.push(e)
    index.set(row.id, e)
  }
  for (const r of rows('SELECT * FROM phases ORDER BY run_id,ordinal')) {
    const e = index.get(r.run_id)
    if (e)
      e.phases[r.ordinal] = {
        kind: r.kind,
        name: r.name,
        planned: r.planned_ms,
        elapsed: r.elapsed_ms,
        status: r.status,
      }
  }
  for (const r of rows('SELECT * FROM productive ORDER BY run_id,attempt,from_ms')) {
    const e = index.get(r.run_id)
    if (!e || r.kind === 'Break') continue
    const clock = oldClocks.get(e.id)
    if (clock?.start === r.started_at) {
      e.date = r.local_date
      e.start = wall(r.started_at, r.offset_min)
    }
    if (e.endDay && clock?.end === r.started_at + r.ms) {
      e.endDay = stamp(r.started_at + r.ms, r.offset_min)
      e.end = wall(r.started_at + r.ms, r.offset_min)
    }
    if (r.local_date < tracking) tracking = r.local_date
    e.spans.push({
      date: r.local_date,
      start: wall(r.started_at, r.offset_min),
      ms: r.ms,
      ordinal: r.ordinal,
      kind: r.kind,
      attempt: r.attempt,
    })
  }
  for (const e of entries) if (!e.legacy && !e.partial && e.date < tracking) tracking = e.date
  return {
    tracking,
    entries,
    goals,
    subjects: rows('SELECT data FROM subjects ORDER BY position').map((r) => JSON.parse(r.data)),
    tasks: rows('SELECT data FROM tasks ORDER BY position').map((r) => {
      const t: Task = JSON.parse(r.data)
      return {
        id: t.id,
        title: t.title,
        subject: t.subject || '_',
        estimate: t.estimate * minute,
        completed: t.completed === null ? '' : day(t.completed),
        when: t.completed === null ? 0 : wall(t.completed),
        scheduled: t.scheduled,
        open: activeTask(t),
        repeat: t.repeat,
      }
    }),
    friends: friends.friends,
    equipped: friends.equipped,
    bonus: Number(db.prepare('SELECT coalesce(sum(amount),0) n FROM bonus_berries').get()!.n),
    inventory: garden.berries,
    eaten: garden.eaten,
    hatches: rows('SELECT count(*) n FROM eggs WHERE result IS NOT NULL')[0].n,
    growth: rows('SELECT stage,date FROM growth_dates ORDER BY stage').map((r) => ({
      stage: r.stage,
      date: r.date,
    })),
  }
}
