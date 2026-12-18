import { day, weekday, shift, monday, first } from '../src/planner'
import { species } from '../src/collection'
import {
  fullDay,
  hour,
  minute,
  days,
  brief,
  periodsFor,
  pageSize,
  type Book,
  type Goal,
  type Daily,
  type Range,
  type Entry,
  type Query,
  type Report,
  type Group,
  type Selection,
  type Bucket,
  type Total,
  type SubjectInfo,
} from '../src/statistics'

const add = (r: Record<string, number>, key: string, n: number) => {
  r[key] = (r[key] ?? 0) + n
}
const blank = (id: string, name: string): Group => ({
  id,
  name,
  count: 0,
  tracked: 0,
  ms: 0,
  tasks: 0,
  completed: 0,
  interrupted: 0,
  remaining: 0,
  pairs: 0,
  estimated: 0,
  actual: 0,
  last: '',
})
const total = (): Total => ({
  ms: 0,
  completed: 0,
  interrupted: 0,
  tasks: 0,
  count: 0,
  avg: 0,
  active: 0,
  berries: 0,
  hit: 0,
  known: 0,
  legacy: 0,
})
const byTime = (a: Group, b: Group) => b.ms - a.ms || b.count - a.count
const inside = (r: Range, d: string, time: number) =>
  d >= r.from && (d < r.to || (d === r.to && time < r.cut))
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
const keyFor = (date: string, g: Query['group']) =>
  g === 'Day' ? date : g === 'Week' ? monday(date) : first(date)
export function goalAt(goals: Goal[], d: string) {
  let lo = 0,
    hi = goals.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (goals[mid].date <= d) lo = mid + 1
    else hi = mid
  }
  return goals[lo - 1]
}
export function goalOn(goals: Goal[], d: string) {
  return goalAt(goals, d)?.values[weekday(d)] ?? null
}
export function streaks(log: Pick<Daily, 'date' | 'ms' | 'goal'>[], today: string) {
  let active = 0,
    goals = 0,
    best = 0,
    bestGoals = 0
  for (const d of log) {
    if (d.date > today || d.goal === 0) continue
    if (d.ms >= 5 * minute) active++
    else if (d.date < today) active = 0
    if (d.goal !== null && d.ms >= d.goal * minute) goals++
    else if (d.date < today) goals = 0
    best = Math.max(best, active)
    bestGoals = Math.max(bestGoals, goals)
  }
  return { active, goals, best, bestGoals }
}
export function splitHours(hours: number[], w: number, start: number, ms: number) {
  while (ms > 0) {
    const n = Math.min(ms, hour - (start % hour))
    hours[w * 24 + (Math.floor(start / hour) % 24)] += n
    start += n
    ms -= n
  }
}
export function buckets(daily: Daily[], group: Query['group']) {
  const result: Bucket[] = []
  let last = ''
  for (const d of daily) {
    const key = keyFor(d.date, group)
    if (key !== last) {
      result.push({ ms: 0, from: d.date, to: d.date, phases: {}, subjects: {}, goal: 0 })
      last = key
    }
    const b = result[result.length - 1]
    b.to = d.date
    b.ms += d.ms
    b.goal = b.goal === null || d.goal === null ? null : b.goal + d.goal
    for (const [k, n] of Object.entries(d.phases)) add(b.phases, k, n)
    for (const [k, n] of Object.entries(d.subjects)) add(b.subjects, k, n)
  }
  return result
}
function catalogFor(book: Book) {
  const catalog = new Map<string, SubjectInfo>(book.subjects.map((s) => [s.id, s]))
  catalog.set('_', { id: '_', name: 'Uncategorised', colour: '#917964', icon: 'Book', archived: false })
  const tasks = new Map(book.tasks.map((t) => [t.id, t.title + (t.scheduled ? ' · ' + t.scheduled : '')])),
    routines = new Map<string, string>()
  const amounts = new Map<string, number>()
  for (const e of book.entries) {
    if (!catalog.has(e.subject))
      catalog.set(e.subject, {
        id: e.subject,
        name: e.name || 'Archived',
        colour: '#937957',
        icon: 'Book',
        archived: true,
      })
    if (e.task !== '_' && !tasks.has(e.task)) tasks.set(e.task, e.title)
    if (!routines.has(e.routine)) routines.set(e.routine, e.plan)
    if (e.task !== '_') for (const s of e.spans) amounts.set(e.task, (amounts.get(e.task) ?? 0) + s.ms)
  }
  tasks.set('_', 'No task')
  return { catalog, amounts, options: { tasks: [...tasks], routines: [...routines] } }
}
function accepts(e: Entry, q: Query) {
  return (
    (!q.subject || q.subject === e.subject) &&
    (!q.task || q.task === e.task) &&
    (!q.routine || q.routine === e.routine) &&
    (!q.partner || q.partner === e.partner) &&
    (!q.outcome || (q.outcome === 'Legacy' ? e.legacy : e.status === q.outcome))
  )
}
function aggregate(
  book: Book,
  filtered: Entry[],
  q: Query,
  r: Range,
  index: ReturnType<typeof catalogFor>,
  details: boolean,
) {
  const { catalog, amounts } = index
  const subjects = new Map<string, Group>(),
    partners = new Map<string, Group>(),
    routines = new Map<string, Group>()
  for (const s of catalog.values())
    if (!q.subject || q.subject === s.id) subjects.set(s.id, blank(s.id, s.name))
  for (const s of species) if (!q.partner || q.partner === s.id) partners.set(s.id, blank(s.id, s.name))
  const log = new Map<string, Daily>(),
    summary = total(),
    hours = Array(168).fill(0) as number[],
    history: Selection[] = []
  const durations: number[] = [],
    matched = new Set<string>()
  const daily = days(r).map((date) => {
    const d: Daily = {
      date,
      ms: 0,
      tasks: 0,
      count: 0,
      main: '',
      phases: {},
      subjects: {},
      goal: goalOn(book.goals, date),
    }
    log.set(date, d)
    return d
  })
  for (const e of filtered) {
    if (e.task !== '_') matched.add(e.task)
    const ended = !!e.endDay && inside(r, e.endDay, e.end)
    const started = inside(r, e.date, e.start)
    let ms = 0,
      last = ''
    const touched = new Set<string>()
    for (const s of e.spans) {
      const d = log.get(s.date)
      if (!d) continue
      const n = Math.min(s.ms, (s.date === r.to ? r.cut : fullDay) - s.start)
      if (n <= 0) continue
      d.ms += n
      ms += n
      if (s.date > last) last = s.date
      touched.add(s.date)
      add(d.phases, s.kind, n)
      add(d.subjects, e.subject, n)
      if (details) splitHours(hours, weekday(s.date), s.start, n)
    }
    if (!ms && !started && !ended) continue
    if (started) touched.add(e.date)
    if (ended) touched.add(e.endDay)
    for (const date of touched) log.get(date)!.count++
    history.push({ entry: e, ms })
    if (e.legacy || e.partial) summary.legacy++
    if (!e.legacy && ms) durations.push(ms)
    if (!partners.has(e.partner)) partners.set(e.partner, blank(e.partner, 'Unknown companion'))
    if (!routines.has(e.routine)) routines.set(e.routine, blank(e.routine, e.plan))
    // Time is split by day. A terminal outcome and its harvest belong to one end date.
    for (const group of [
      summary,
      subjects.get(e.subject)!,
      partners.get(e.partner)!,
      routines.get(e.routine)!,
    ]) {
      group.ms += ms
      group.count++
      if (ended && e.status === 'Completed') group.completed++
      if (ended && e.status === 'Interrupted') group.interrupted++
      if ('last' in group && ms) {
        group.tracked++
        if (last > group.last) group.last = last
      }
    }
    if (ended) summary.berries += e.berries ?? 0
  }
  const tasks: Report['tasks'] = []
  const estimates = { count: 0, difference: 0 }
  for (const t of book.tasks) {
    const g = subjects.get(t.subject)
    if (!g || (q.task && q.task !== t.id) || ((q.partner || q.outcome || q.routine) && !matched.has(t.id)))
      continue
    if (t.open) g.remaining++
    const actual = amounts.get(t.id) ?? 0
    if (details && q.detail === t.subject) tasks.push({ ...t, ms: actual })
    if (!t.completed || !inside(r, t.completed, t.when)) continue
    g.tasks++
    summary.tasks++
    log.get(t.completed)!.tasks++
    // Compare whole tasks only. Missing estimates and untracked check-offs are not zero-minute work.
    if (t.estimate > 0 && actual > 0) {
      g.pairs++
      g.estimated += t.estimate
      g.actual += actual
      estimates.count++
      estimates.difference += actual - t.estimate
    }
  }
  for (const d of daily) {
    if (d.ms >= 5 * minute) summary.active++
    if (d.goal !== null && d.goal > 0) {
      summary.known++
      if (d.ms >= d.goal * minute) summary.hit++
    }
    d.main =
      catalog.get(Object.keys(d.subjects).sort((a, b) => d.subjects[b] - d.subjects[a])[0])?.name ?? ''
  }
  durations.sort((a, b) => a - b)
  const len = durations.length,
    median = len ? (durations[Math.floor((len - 1) / 2)] + durations[Math.floor(len / 2)]) / 2 : 0
  summary.avg = len ? summary.ms / len : 0
  return {
    summary,
    daily,
    hours,
    history,
    estimates,
    tasks,
    median,
    subjects: [...subjects.values()].sort(byTime),
    partners: [...partners.values()].sort(byTime),
    routines: [...routines.values()].sort(byTime),
  }
}

export function observations(
  current: ReturnType<typeof aggregate>,
  previous: ReturnType<typeof aggregate>,
) {
  const result: string[] = []
  const s = current.summary
  if (s.active >= 2 && previous.summary.active >= 2) {
    const change = current.subjects
      .map((x) => {
        const before = previous.subjects.find((b) => b.id === x.id)
        return {
          name: x.name,
          diff: x.ms - (before?.ms ?? 0),
          ok: before && before.tracked >= 2 && x.tracked >= 2,
        }
      })
      .filter((x) => x.ok && Math.abs(x.diff) >= 10 * minute)
      .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))[0]
    if (change)
      result.push(
        change.name +
          ' took ' +
          brief(Math.abs(change.diff)) +
          (change.diff > 0 ? ' more' : ' less') +
          ' than in the previous week.',
      )
  }
  if (s.completed + s.interrupted >= 5)
    result.push(
      'You finished ' +
        s.completed +
        ' of ' +
        (s.completed + s.interrupted) +
        ' sessions that ended this week.',
    )
  if (current.estimates.count >= 3) {
    const n = current.estimates.count,
      d = current.estimates.difference / n
    result.push(
      'Across ' +
        n +
        ' estimated tasks, actual study averaged ' +
        (Math.abs(d) < minute
          ? 'within a minute of the estimate.'
          : brief(Math.abs(d)) + (d > 0 ? ' over' : ' under') + ' the estimate.'),
    )
  }
  if (s.known >= 3 && s.hit)
    result.push('You reached the daily target on ' + s.hit + ' of ' + s.known + ' days with a known goal.')
  return result.slice(0, 3)
}
export function calculate(book: Book, q: Query, now: number, allRows = false): Report {
  const today = day(now),
    index = catalogFor(book)
  const earliest = book.entries.reduce(
    (d, e) => (e.date < d ? e.date : d),
    book.tasks.reduce(
      (d, t) => (t.completed && t.completed < d ? t.completed : d),
      book.tracking < today ? book.tracking : today,
    ),
  )
  const weekly = q.view === 'Weekly',
    period = weekly ? { ...q, period: 'This week' as const, step: q.week } : q
  const { current: range, previous } = periodsFor(period, now, earliest)
  const filtered = book.entries.filter((e) => accepts(e, q))
  const a = aggregate(book, filtered, q, range, index, true)
  const b = aggregate(book, filtered, q, previous, index, false)
  const annual = q.view === 'Activity'
  const activityRange: Range = {
    from: q.rolling ? shift(today, -363) : q.year + '-01-01',
    to: q.rolling ? today : q.year + '-12-31',
    cut: fullDay,
  }
  const calendar = annual ? aggregate(book, filtered, q, activityRange, index, false).daily : a.daily
  const nonzero = a.daily.filter((d) => d.ms > 0).sort((x, y) => y.ms - x.ms)
  const name = (g?: Group) => (g && g.ms ? g.name : '—')
  const activeSubjects = a.subjects.filter((s) => s.id !== '_' && !index.catalog.get(s.id)?.archived)
  const fav = [...a.partners].filter((s) => s.count && s.id !== '_').sort((a, b) => b.count - a.count)[0]
  const goals = goalAt(book.goals, today)
  const week = monday(today)
  const habitLog = new Map<string, number>()
  // Streaks and current goals describe the whole journal, independently of chart filters.
  let earned = 0,
    legacy = 0
  for (const e of book.entries) {
    earned += e.berries ?? 0
    if (e.legacy || e.partial) legacy++
    for (const s of e.spans) habitLog.set(s.date, (habitLog.get(s.date) ?? 0) + s.ms)
  }
  const dailyLog = days({ from: book.tracking, to: today, cut: fullDay }).map((date) => ({
    date,
    goal: goalOn(book.goals, date),
    ms: habitLog.get(date) ?? 0,
  }))
  const match = q.search.trim().toLowerCase()
  const hits = !match
    ? a.history
    : a.history.filter(({ entry: e }) =>
        [e.name, e.title, e.plan, index.catalog.get(e.subject)?.name].some((s) =>
          s?.toLowerCase().includes(match),
        ),
      )
  const detail =
    q.detail && q.view === 'Subjects'
      ? aggregate(
          book,
          filtered.filter((e) => e.subject === q.detail),
          { ...q, subject: q.detail },
          range,
          index,
          false,
        ).daily
      : a.daily
  const target = goals?.weekly ?? sum(goals?.values ?? [])
  return {
    ...a,
    ...streaks(dailyLog, today),
    catalog: [...index.catalog.values()],
    daily: calendar,
    bars: buckets(detail, q.group),
    range,
    previous,
    prior: b.summary,
    today: habitLog.get(today) ?? 0,
    thisWeek: sum(dailyLog.filter((d) => d.date >= week).map((d) => d.ms)),
    dailyTarget: goalOn(book.goals, today),
    target,
    matches: hits.length,
    history: allRows
      ? hits
      : q.view === 'History'
        ? hits.slice(q.page * pageSize, (q.page + 1) * pageSize)
        : [],
    options: index.options,
    observations: weekly ? observations(a, b) : [],
    bestDay: nonzero[0]?.date ?? '',
    least: a.summary.ms ? (activeSubjects.at(-1)?.name ?? '—') : '—',
    top: name(a.subjects[0]),
    favourite: fav?.name ?? '—',
    tracking: book.tracking,
    earliest,
    friends: book.friends,
    equipped: book.equipped,
    inventory: book.inventory,
    eaten: book.eaten,
    growth: book.growth,
    hatches: book.hatches,
    bonus: book.bonus ?? 0,
    earned: earned + (book.bonus ?? 0),
    legacy,
  }
}
