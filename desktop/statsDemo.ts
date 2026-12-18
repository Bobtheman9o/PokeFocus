import { day, shift, weekday, dateOf } from '../src/planner'
import { species } from '../src/collection'
import { growth, stage } from '../src/rewards'
import {
  fullDay,
  minute,
  wall,
  type Source,
  type Entry,
  type Book,
  type SubjectInfo,
} from '../src/statistics'

const classes = [
  ['Physics SL', 'Planet', '#417bac', 'Momentum questions', 'Check IA uncertainties', 'Circuit diagrams'],
  [
    'Mathematics AA SL',
    'Calculator',
    '#328669',
    'Practise differentiation',
    'Vectors paper',
    'Integration by parts',
  ],
  ['Psychology HL', 'Brain', '#c65376', 'Revise PTSD', 'Memory models', 'Evaluate a case study'],
  ['French B', 'Globe', '#8562ae', 'Vocabulary practice', 'Listening practice', 'Oral prompts'],
  ['English', 'Pencil', '#b56b30', 'Read chapter three', 'Annotate the opening scene', 'Essay outline'],
  ['TOK', 'Book', '#977342', 'Finish counterclaim', 'Exhibition notes', 'Review sources'],
] as const
const plans = [
  ['Study Session', 3, 17, 5, 5],
  ['Deep revision', 5, 40, 5, 10],
  ['Single timer', 0, 25, 0, 0],
  ['Quick review', 0, 10, 5, 0],
  ['Past papers', 5, 55, 10, 5],
] as const

// This fixture has no storage connection. Build the same input shape used by
// the read-only projection, anchored to local calendar dates.
export function example(source: Source, now: number): Book {
  if (source === 'Real') throw Error('Choose a practice dataset')
  const large = source === 'Large'
  const count = large
    ? 3650
    : source === 'One year'
      ? 365
      : source === 'One month'
        ? 30
        : source === 'First week'
          ? 7
          : 0
  const today = day(now),
    first = shift(today, 1 - Math.max(1, count))
  const subjects: SubjectInfo[] = classes.map(([name, icon, colour], i) => ({
    id: 's' + i,
    name,
    icon,
    colour,
    archived: false,
  }))
  const book: Book = {
    entries: [],
    tasks: [],
    subjects: count ? subjects : [],
    goals: [{ date: first, values: [120, 120, 120, 120, 120, 180, 0], weekly: null }],
    friends: species
      .map((s, i) => ({
        id: s.id,
        obtained: dateOf(shift(first, i * 3)).getTime(),
        nickname: '',
        favourite: false,
        minutes: 0,
        sessions: 0,
      }))
      .filter((f) => f.obtained <= now || f.id === 'pikachu'),
    equipped: 'pikachu',
    hatches: 0,
    inventory: 0,
    eaten: 0,
    growth: [],
    tracking: first,
  }
  book.friends[0].obtained = Math.min(now, book.friends[0].obtained)
  book.hatches = book.friends.length - 1
  let seed = 31591,
    carry = 0
  const roll = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * n)
  }
  for (let i = 0; i < count; i++) {
    const date = shift(first, i),
      age = count - i - 1,
      dow = weekday(date),
      m = date.slice(5, 7)
    const exams = ['05', '06', '11'].includes(m)
    if (
      !large &&
      age > 6 &&
      (roll(10) < 1 || (m === '07' && roll(10) < 8) || date.endsWith('12-25') || (dow === 6 && roll(4)))
    )
      continue
    const sessions = large ? 4 : age <= 6 ? [4, 3, 5, 2, 4, 3, 4][6 - age] : 1 + roll(exams ? 6 : 5)
    const unlocked = book.friends.filter((_, k) => i >= k * 3)
    for (let j = 0; j < sessions; j++) {
      const start =
        ((age % 19 === 3 && j === sessions - 1
          ? 23 * 60 + 52
          : [6 * 60 + 25, 12 * 60 + 10, 15 * 60 + 35, 17 * 60 + 25, 19 * 60 + 10, 21 * 60][j]) +
          roll(8)) *
        minute
      const idx = roll(10) < 8 ? roll(4) : roll(6),
        sub = subjects[idx]
      const unknown = roll(20) === 1
      const task = unknown ? '_' : 't' + i + '-' + j
      const title = unknown ? '' : classes[idx][3 + roll(3)]!
      const which = exams && roll(4) === 0 ? 4 : roll(5)
      const [plan, ...mins] = plans[which]
      const interrupted = roll(8) === 0
      const friend = unlocked[roll(10) < 4 ? 0 : roll(unlocked.length)]
      const elapsed = (interrupted ? 2 + roll(11) : mins.reduce<number>((a, b) => a + b, 0)) * minute
      if (!age && start + elapsed > wall(now)) continue
      const endDay = start + elapsed >= fullDay ? shift(date, 1) : date
      const e: Entry = {
        id: 'example-' + i + '-' + j,
        date,
        start,
        endDay,
        end: (start + elapsed) % fullDay,
        elapsed,
        subject: unknown ? '_' : sub.id,
        name: unknown ? '' : sub.name,
        task,
        title,
        routine: which === 2 ? '_' : 'r' + which,
        plan,
        partner: friend.id,
        status: interrupted ? 'Interrupted' : 'Completed',
        legacy: false,
        partial: false,
        attempt: 0,
        spans: [],
        phases: [],
        berries: null,
        eligible: null,
        result: '',
        note: '',
        editable: !interrupted && !unknown,
      }
      let used = 0,
        productive = 0
      for (const [k, n] of mins.entries()) {
        if (!n) continue
        const kind = ['Preparation', 'Focus', 'Review', 'Break'][k]
        const ms = Math.min(elapsed - used, n * minute)
        e.phases.push({
          kind,
          name: kind,
          elapsed: ms,
          planned: n * minute,
          status: ms === n * minute ? 'completed' : ms ? 'ended' : 'Unrecorded',
        })
        if (ms && kind !== 'Break') {
          productive += ms
          const at = start + used
          const before = Math.max(0, Math.min(fullDay - at, ms))
          const ordinal = e.phases.length - 1
          if (before) e.spans.push({ date, start: at, ms: before, kind, ordinal, attempt: 0 })
          if (ms > before)
            e.spans.push({
              date: endDay,
              start: Math.max(at - fullDay, 0),
              ms: ms - before,
              kind,
              ordinal,
              attempt: 0,
            })
        }
        used += ms
      }
      if (!interrupted) {
        e.eligible = productive / minute
        friend.minutes += e.eligible
        friend.sessions++
        e.berries = Math.floor((carry + e.eligible) / 5)
        carry = (carry + e.eligible) % 5
        book.inventory += e.berries
        if (!unknown) {
          e.result = roll(5) ? 'Finished the task' : 'Made progress'
          e.note = [
            'Try the last question again tomorrow.',
            'The worked example helped.',
            'Review these notes before the next paper.',
            '',
          ][roll(4)]
        }
      }
      const done = e.result === 'Finished the task'
      if (!unknown)
        book.tasks.push({
          id: task,
          subject: sub.id,
          title,
          completed: done ? endDay : '',
          when: e.end,
          estimate: [15, 25, 30, 45, 60][roll(5)] * minute,
          open: !done && age < 14,
          scheduled: date,
          repeat: idx === 3 ? 'Weekdays' : 'Never',
        })
      book.entries.push(e)
    }
    const prev = stage(book.eaten),
      fed = Math.max(0, book.inventory - 12)
    book.inventory -= fed
    book.eaten += fed
    for (let k = prev + 1; k <= stage(book.eaten); k++) if (growth[k]) book.growth.push({ stage: k, date })
  }
  book.entries.reverse()
  book.tasks.reverse()
  return book
}
