import { day, shift, validDay, month, monday, pad, first } from './planner'
import type { SubjectFields } from './planner'
import type { Friend } from './collection'

export const minute = 60000,
  hour = 60 * minute,
  fullDay = 24 * hour
export const periods = [
  'Today',
  'Yesterday',
  'This week',
  'Last week',
  'Last 7 days',
  'Last 30 days',
  'This month',
  'Last month',
  'This year',
  'All time',
  'Custom',
] as const
export const pages = ['Overview', 'Subjects', 'Activity', 'History', 'Companions', 'Weekly'] as const
export const datasets = ['Real', 'Empty', 'First week', 'One month', 'One year', 'Large'] as const
export const exportsList = ['Sessions', 'Daily totals', 'Subject summary', 'Weekly report'] as const
export const groupings = ['Day', 'Week', 'Month'] as const
export const results = ['Completed', 'Interrupted', 'Active', 'Legacy'] as const
export const pageSize = 20
export type Source = (typeof datasets)[number]
export type Page = (typeof pages)[number]
export type Period = (typeof periods)[number]
export type ExportName = (typeof exportsList)[number]
export type Filters = { subject: string; task: string; routine: string; partner: string; outcome: string }
export const noFilters: Filters = { subject: '', task: '', routine: '', partner: '', outcome: '' }
export type Query = Filters & {
  source: Source
  view: Page
  period: Period
  step: number
  from: string
  to: string
  search: string
  page: number
  year: number
  rolling: boolean
  week: number
  group: (typeof groupings)[number]
  detail: string
}
export const initialQuery = (source: Source, now: number): Query => ({
  ...noFilters,
  source,
  view: 'Overview',
  period: 'Last 7 days',
  step: 0,
  from: shift(day(now), -6),
  to: day(now),
  search: '',
  page: 0,
  year: new Date(now).getFullYear(),
  rolling: false,
  week: 0,
  group: 'Day',
  detail: '',
})
export type StatRequest =
  | { op: 'read'; query: Query }
  | { op: 'note'; query: Query; id: string; note: string }
  | {
      op: 'export'
      query: Query
      kind: ExportName
      titles: boolean
      notes: boolean
      pixels?: Uint8ClampedArray
    }
export const dayCount = (a: string, b: string) => 1 + Math.round((Date.parse(b) - Date.parse(a)) / fullDay)
export const wall = (stamp: number, offset = -new Date(stamp).getTimezoneOffset()) =>
  (((stamp + offset * minute) % fullDay) + fullDay) % fullDay
export const timeText = (ms: number) => pad(Math.floor(ms / hour)) + ':' + pad(Math.floor(ms / minute) % 60)
export function exact(ms: number) {
  const n = Math.round(ms)
  return [
    n >= hour ? Math.floor(n / hour) + 'h' : '',
    n % hour >= minute ? Math.floor((n % hour) / minute) + 'm' : '',
    n % minute || !n ? (n % minute) / 1000 + 's' : '',
  ]
    .filter(Boolean)
    .join(' ')
}
export function brief(ms: number) {
  if (ms < minute) return ms > 0 ? (ms < 1000 ? '<1s' : Math.floor(ms / 1000) + 's') : '0m'
  const m = Math.floor(ms / minute)
  return m < 60 ? m + 'm' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '')
}
export const pct = (n: number, d: number) => (d ? Math.round((n * 100) / d) + '%' : '—')
export const strength = (ms: number) =>
  ms <= 0
    ? 0
    : ms < 30 * minute
      ? 1
      : ms < 60 * minute
        ? 2
        : ms < 120 * minute
          ? 3
          : ms < 180 * minute
            ? 4
            : 5
export interface Range {
  from: string
  to: string
  cut: number
}
export const days = (r: Range) => Array.from({ length: dayCount(r.from, r.to) }, (_, i) => shift(r.from, i))
export function periodsFor(q: Query, now: number, earliest: string) {
  const today = day(now),
    step = q.step
  let from = q.from,
    to = q.to,
    unit: 'month' | 'year' | 'days' = 'days'
  switch (q.period) {
    case 'Today':
    case 'Yesterday':
      from = to = shift(today, step - (q.period === 'Yesterday' ? 1 : 0))
      break
    case 'This week':
    case 'Last week':
      from = shift(monday(today), 7 * (step - (q.period === 'Last week' ? 1 : 0)))
      to = shift(from, 6)
      break
    case 'Last 7 days':
    case 'Last 30 days': {
      const n = q.period === 'Last 7 days' ? 7 : 30
      to = shift(today, n * step)
      from = shift(to, 1 - n)
      break
    }
    case 'This month':
    case 'Last month':
      unit = 'month'
      from = month(today, step - (q.period === 'Last month' ? 1 : 0))
      to = shift(month(from, 1), -1)
      break
    case 'This year':
      unit = 'year'
      from = String(new Date(now).getFullYear() + step) + '-01-01'
      to = from.slice(0, 4) + '-12-31'
      break
    case 'All time':
      from = earliest
      to = today
      break
    case 'Custom': {
      const n = dayCount(from, to)
      from = shift(from, step * n)
      to = shift(to, step * n)
    }
  }
  const prev =
    unit === 'month'
      ? month(from, -1)
      : unit === 'year'
        ? month(from, -12)
        : shift(from, -dayCount(from, to))
  const current: Range = { from, to, cut: fullDay },
    previous: Range = { from: prev, to: shift(from, -1), cut: fullDay }
  if (from <= today && to >= today) {
    // Data already ends at the newest checkpoint. A repeated local hour can contain
    // earlier intervals with a later wall time. Only trim the comparison.
    current.to = today
    const same =
      unit === 'year' ? prev.slice(0, 4) + today.slice(4) : shift(prev, dayCount(from, today) - 1)
    if (same <= previous.to && validDay(same)) {
      previous.to = same
      previous.cut = wall(now)
    } else if (unit === 'year' && !validDay(same)) previous.to = shift(month(first(same), 1), -1)
  }
  return { current, previous }
}
export function validRequest(c: StatRequest, demo: boolean) {
  if (!c || typeof c !== 'object' || !c.query) return false
  const q = c.query
  const str = (s: string, n = 180) => typeof s === 'string' && s.length <= n
  const int = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi
  if (
    !datasets.includes(q.source) ||
    demo !== (q.source !== 'Real') ||
    !pages.includes(q.view) ||
    !periods.includes(q.period) ||
    !groupings.includes(q.group) ||
    !validDay(q.from) ||
    !validDay(q.to) ||
    q.from > q.to ||
    dayCount(q.from, q.to) > 36600 ||
    !int(q.step, -36600, 36600) ||
    !int(q.week, -5200, 5200) ||
    !int(q.year, 1900, 9998) ||
    !int(q.page, 0, 10000000) ||
    typeof q.rolling !== 'boolean' ||
    ![q.subject, q.task, q.routine, q.partner, q.search, q.detail].every((v) => str(v)) ||
    !['', ...results].includes(q.outcome)
  )
    return false
  const r = periodsFor(
    q.view === 'Weekly' ? { ...q, period: 'This week', step: q.week } : q,
    Date.now(),
    day(),
  ).current
  if (!validDay(r.from) || !validDay(r.to)) return false
  if (c.op === 'read') return true
  if (c.op === 'note') return str(c.id) && !!c.id && str(c.note, 600)
  return (
    c.op === 'export' &&
    exportsList.includes(c.kind) &&
    typeof c.titles === 'boolean' &&
    typeof c.notes === 'boolean' &&
    (c.kind === 'Weekly report'
      ? c.pixels instanceof Uint8ClampedArray && c.pixels.length === 960 * 680 * 4
      : c.pixels === undefined)
  )
}
export type SubjectInfo = Pick<SubjectFields, 'colour' | 'name' | 'icon'> & {
  id: string
  archived: boolean
}
export type Goal = { date: string; values: number[]; weekly: number | null }
export type Work = {
  id: string
  subject: string
  title: string
  completed: string
  when: number
  open: boolean
  estimate: number
  scheduled: string
  repeat: string
}
export type Span = {
  date: string
  start: number
  ms: number
  kind: string
  attempt: number
  ordinal: number
}
export type PhaseItem = { kind: string; name: string; planned: number; elapsed: number; status: string }
export type Entry = {
  id: string
  date: string
  start: number
  endDay: string
  end: number
  elapsed: number
  subject: string
  name: string
  task: string
  title: string
  routine: string
  plan: string
  partner: string
  status: 'Completed' | 'Interrupted' | 'Active'
  legacy: boolean
  partial: boolean
  attempt: number
  spans: Span[]
  phases: PhaseItem[]
  berries: number | null
  eligible: number | null
  result: string
  note: string
  editable: boolean
}
export type Book = {
  entries: Entry[]
  goals: Goal[]
  tasks: Work[]
  subjects: SubjectInfo[]
  friends: Friend[]
  equipped: string
  hatches: number
  bonus?: number
  inventory: number
  eaten: number
  growth: { stage: number; date: string }[]
  tracking: string
}
export type Daily = {
  date: string
  ms: number
  goal: number | null
  tasks: number
  count: number
  main: string
  phases: Record<string, number>
  subjects: Record<string, number>
}
export type Total = {
  ms: number
  completed: number
  interrupted: number
  tasks: number
  count: number
  avg: number
  active: number
  berries: number
  hit: number
  known: number
  legacy: number
}
export type Group = {
  tracked: number
  id: string
  name: string
  ms: number
  completed: number
  interrupted: number
  count: number
  tasks: number
  remaining: number
  actual: number
  estimated: number
  pairs: number
  last: string
}
export type Bucket = {
  from: string
  to: string
  ms: number
  phases: Record<string, number>
  subjects: Record<string, number>
  goal: number | null
}
export type Selection = { entry: Entry; ms: number }
export type Report = {
  range: Range
  previous: Range
  summary: Total
  prior: Total
  subjects: Group[]
  partners: Group[]
  routines: Group[]
  catalog: SubjectInfo[]
  daily: Daily[]
  bars: Bucket[]
  hours: number[]
  median: number
  active: number
  best: number
  goals: number
  bestGoals: number
  today: number
  thisWeek: number
  target: number
  dailyTarget: number | null
  matches: number
  history: Selection[]
  tasks: (Work & { ms: number })[]
  options: { tasks: [string, string][]; routines: [string, string][] }
  estimates: { count: number; difference: number }
  observations: string[]
  bestDay: string
  least: string
  top: string
  favourite: string
  tracking: string
  earliest: string
  friends: Friend[]
  equipped: string
  hatches: number
  inventory: number
  eaten: number
  growth: Book['growth']
  bonus: number
  earned: number
  legacy: number
}
