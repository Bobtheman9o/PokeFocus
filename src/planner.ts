import type { Library } from './routines'
export const icons = [
  'Book',
  'Calculator',
  'Planet',
  'Brain',
  'Flask',
  'Pencil',
  'Globe',
  'Star',
  'Leaf',
  'Music',
] as const
export const colours = [
  '#47836a',
  '#4971b4',
  '#b55b87',
  '#b47934',
  '#935bb1',
  '#378592',
  '#c85d48',
  '#6c709c',
  '#628b46',
  '#876446',
]
export const subjects = [
  'Mathematics AA SL',
  'Physics SL',
  'Psychology HL',
  'Economics',
  'English',
  'French B',
  'TOK',
  'Extended Essay',
  'CAS',
  'Other',
]
export const priorities = ['Low', 'Medium', 'High', 'Urgent'] as const
export const statuses = ['To do', 'In progress', 'Completed', 'Archived'] as const
export const repeats = ['Never', 'Daily', 'Weekdays', 'Weekly', 'Custom'] as const
export const outcomes = [
  'Finished the task',
  'Made progress',
  'Need another session',
  'Got distracted',
  'Dismissed',
] as const
export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const pad = (n: number) => String(n).padStart(2, '0')
export function day(input: number | Date = Date.now()) {
  const d = new Date(input)
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}
export const dateOf = (d: string) => new Date(d + 'T12:00:00')
export const validDay = (d: string) =>
  typeof d === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  d >= '1900-01-01' &&
  d < '9999-01-01' &&
  day(dateOf(d)) === d
export function shift(d: string, n: number) {
  const a = dateOf(d)
  a.setDate(a.getDate() + n)
  return day(a)
}
export const weekday = (d: string) => (dateOf(d).getDay() + 6) % 7
export const monday = (d: string) => shift(d, -weekday(d))
export const first = (d: string) => d.slice(0, 7) + '-01'
export function month(d: string, n: number) {
  const a = dateOf(first(d))
  a.setMonth(a.getMonth() + n)
  return day(a)
}
export const calendar = (d: string) => Array.from({ length: 42 }, (_, i) => shift(monday(first(d)), i))
export const formatDay = (
  d: string,
  opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' },
) => dateOf(d).toLocaleDateString('en-GB', opts)
export const minutes = (n: number) =>
  n >= 60 ? Math.floor(n / 60) + 'h' + (n % 60 ? ' ' + (n % 60) + 'm' : '') : n + 'm'
export function duration(ms: number) {
  const min = Math.floor(ms / 60000),
    sec = Math.floor(ms / 1000) % 60
  if (ms > 0 && !min) return sec ? sec + 's' : '<1s'
  return minutes(min) + (sec ? ' ' + sec + 's' : '')
}
export type SubjectFields = {
  name: string
  short: string
  level: string
  colour: string
  icon: (typeof icons)[number]
  routine: string
  partner: string
}
export type Subject = SubjectFields & { id: string; archived: boolean }
export function blankSubject(i = 0): SubjectFields {
  return {
    name: '',
    short: '',
    level: '',
    colour: colours[i % colours.length],
    icon: icons[i % icons.length],
    routine: '',
    partner: '',
  }
}
export type TaskFields = {
  title: string
  description: string
  subject: string
  estimate: number
  priority: (typeof priorities)[number]
  due: string
  time: string
  scheduled: string
  status: (typeof statuses)[number]
  routine: string
  subtasks: { title: string; done: boolean }[]
  repeat: (typeof repeats)[number]
  days: number[]
}
export type Task = TaskFields & {
  id: string
  created: number
  completed: number | null
  series: string
  occurrence: string
  edited: boolean
  deleted: boolean
}
export function blankTask(title = '', scheduled = ''): TaskFields {
  return {
    title,
    description: '',
    subject: '',
    estimate: 25,
    priority: 'Medium',
    due: '',
    time: '',
    scheduled,
    status: 'To do',
    routine: '',
    subtasks: [],
    repeat: 'Never',
    days: [],
  }
}
export const activeTask = (t: Task) => !t.deleted && t.status !== 'Archived' && t.status !== 'Completed'
export const overdue = (t: Task, now: number) =>
  !!t.due &&
  activeTask(t) &&
  (t.due < day(now) || (t.due === day(now) && !!t.time && new Date(t.due + 'T' + t.time).getTime() < now))
export const scheduledOn = (t: Task, d: string) => t.scheduled === d
export const matchesDay = (t: Task, d: string) =>
  scheduledOn(t, d) || t.due === d || (t.completed !== null && day(t.completed) === d)
export function recurs(t: TaskFields, d: string) {
  const w = weekday(d)
  return (
    t.repeat === 'Daily' ||
    (t.repeat === 'Weekdays' && w < 5) ||
    (t.repeat === 'Weekly' && w === weekday(t.scheduled)) ||
    (t.repeat === 'Custom' && t.days.includes(w))
  )
}
export type Context = {
  task: string
  title: string
  subject: string
  name: string
  colour: string
  estimate: number
  partner: string
}
export type Reflection = { run: string; context: Context; ms: number; berries: number; ended: number }
export type PlanData = {
  weekly?: number | null
  tasks: Task[]
  subjects: Subject[]
  top: Record<string, string[]>
  goals: number[]
  privateTitles: boolean
  through: string
}
export type Planner = PlanData & {
  actual: Record<string, number>
  daily: Record<string, number>
  reflections: Reflection[]
}
export type Focus = { task: string; subject: string; routine: string; minutes: number; partner: string }
export type JournalEdit =
  | { op: 'subject'; id: string; fields: SubjectFields }
  | { op: 'archiveSubject'; id: string }
  | { op: 'template' }
  | { op: 'task'; id: string; fields: TaskFields }
  | { op: 'quick'; title: string; scheduled: string; subject?: string }
  | { op: 'toggle' | 'archive' | 'duplicate' | 'delete'; id: string }
  | {
      op: 'move'
      id: string
      kind: 'subject' | 'task' | 'top'
      offset: number
      date: string
      other?: string
    }
  | { op: 'pin'; id: string; date: string }
  | { op: 'schedule'; ids: string[]; date: string }
  | { op: 'goals'; values: number[]; weekly?: number | null }
  | { op: 'privacy'; hide: boolean }
  | { op: 'through'; date: string }
  | { op: 'reflect'; run: string; result: (typeof outcomes)[number]; note: string }
export type PlanningCommand =
  | { type: 'journal'; open: boolean; demo: boolean; statistics?: boolean }
  | { type: 'plan'; edit: JournalEdit; demo: boolean }
  | { type: 'focus'; value: Focus; demo: boolean }
export function focusDefaults(
  p: Planner,
  l: Library,
  partner: string,
  t?: Task,
  subjectId?: string,
): Focus {
  const subject = t?.subject ?? subjectId ?? '',
    sub = p.subjects.find((x) => x.id === subject)
  const routine =
    [t?.routine, sub?.routine, l.tab === 'routines' ? l.selected : null].find(
      (id) => id && l.routines.some((r) => r.id === id),
    ) || ''
  return { task: t?.id ?? '', subject, routine, minutes: l.minutes, partner: sub?.partner || partner }
}
// Count only full blocks so the first few seconds do not look like a completed interval.
export function goalProgress(ms: number, minutes: number) {
  const fraction = minutes > 0 ? Math.min(1, ms / (minutes * 60000)) : 0
  return { blocks: Math.floor(fraction * 24), percent: Math.floor(fraction * 100) }
}
export function workload(p: Planner, d: string) {
  const goal = p.goals[weekday(d)],
    done = p.daily[d] ?? 0
  const planned = p.tasks
    .filter((t) => activeTask(t) && t.scheduled === d)
    .reduce((n, t) => n + Math.max(0, t.estimate * 60000 - (p.actual[t.id] ?? 0)), 0)
  return { goal, done, planned, over: Math.max(0, Math.ceil((planned + done) / 60000) - goal) }
}
export function todayGroups(p: Planner, now: number) {
  const d = day(now),
    open = p.tasks.filter(activeTask)
  const late = open.filter((t) => overdue(t, now) || (t.scheduled && t.scheduled < d))
  const due = open.filter((t) => !late.includes(t) && (t.scheduled === d || t.due === d))
  const free = open.filter((t) => !late.includes(t) && !due.includes(t) && !t.scheduled)
  const done = p.tasks.filter(
    (t) => !t.deleted && t.status === 'Completed' && t.completed !== null && day(t.completed) === d,
  )
  return { late, due, free, done }
}
