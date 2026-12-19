import { species } from './collection'
import { monday, weekday } from './planner'

export const balance = {
  minute: 60000,
  daily: { xp: 10, berries: 1 },
  weekly: { xp: 40, berries: 2 },
  badge: [5, 10, 20, 35],
  levels: 100,
  first: 20,
  step: 6,
  curve: 0.075,
  dailyLimit: 60,
  weeklyLimit: 300,
  activeMinutes: 5,
}
export const thresholds = [0]
for (let i = 0; i < balance.levels - 1; i++)
  thresholds.push(thresholds[i] + balance.first + i * balance.step + Math.floor(i * i * balance.curve))
export const rank = (xp: number) => thresholds.filter((t) => xp >= t).length
export function meter(xp: number) {
  const level = rank(xp),
    floor = thresholds[level - 1],
    next = thresholds[level]
  return { level, floor, next, fraction: next ? (xp - floor) / (next - floor) : 1 }
}
export const backgrounds = ['Orchard', 'Harbour', 'Moonrise', 'Amber hills', 'Sakura']
export const borders = ['Oak', 'Jade', 'Royal', 'Honeycomb', 'Aurora']
export const effects = ['None', 'Fireflies', 'Petals']
export const pins = ['None', 'Sunburst', 'North star', 'Leaf pin']
export const avatars = ['Classic Red', 'Valor', 'Mystic', 'Instinct']
export const weeklyGifts = [
  'Moonrise',
  'Royal',
  'Fireflies',
  'Sunburst',
  'Amber hills',
  'Honeycomb',
  'Petals',
  'North star',
  'Sakura',
  'Aurora',
  'Leaf pin',
]
export const starters = ['None', 'Orchard', 'Harbour', 'Oak', 'Jade']
export const categories = [
  'Study time',
  'Consistency',
  'Focus',
  'Task completion',
  'Subject variety',
  'Collection',
  'Friendship',
  'Garden progression',
  'Exploration',
] as const
export const metals = ['Bronze', 'Silver', 'Gold', 'Special']
export type Badge = {
  id: string
  name: string
  category: (typeof categories)[number]
  metric: string
  target: number
  description: string
  tier: number
  xp: number
  symbol: number
}
export const badges: Badge[] = []
function series(
  category: number,
  symbol: number,
  metric: string,
  base: string,
  targets: number[],
  names: string[],
) {
  targets.forEach((target, i) => {
    const tier = Math.min(3, Math.floor((i * 4) / targets.length))
    badges.push({
      id: metric + '-' + target,
      category: categories[category],
      metric,
      target,
      name: names[i],
      description: base.replace('#', String(target)).replace('(s)', target === 1 ? '' : 's'),
      tier,
      xp: balance.badge[tier],
      symbol,
    })
  })
}
series(
  0,
  0,
  'minutes',
  'Study for # productive minute(s).',
  [60, 300, 600, 1500, 3000, 6000, 15000, 30000, 60000],
  [
    'First chapter',
    'Page turner',
    'Worn bookmark',
    'Pocket library',
    'Field scholar',
    'Centennial',
    'Archive keeper',
    'Living library',
    'Thousand-hour legend',
  ],
)
for (const b of badges)
  b.description =
    'Study for ' +
    (b.target / 60).toLocaleString('en-US') +
    ' productive ' +
    (b.target === 60 ? 'hour.' : 'hours.')
series(
  1,
  1,
  'best',
  'Reach a # day study streak.',
  [3, 7, 14, 30, 100],
  ['Warm embers', 'Steady flame', 'Torch bearer', 'Hearth keeper', 'Eternal flame'],
)
series(
  1,
  2,
  'days',
  'Study at least five minutes on # day(s).',
  [1, 10, 50, 365],
  ['Hello, sunshine', 'Early bloom', 'Sun seeker', 'A year in light'],
)
series(
  2,
  3,
  'sessions',
  'Finish # productive session(s).',
  [1, 10, 50, 100, 500],
  ['Off we go', 'Lap counter', 'Sure footing', 'Trail guide', 'Marathon mind'],
)
series(
  2,
  3,
  'focus',
  'Spend # minute(s) in Focus phases.',
  [25, 300, 1500, 6000],
  ['Quiet start', 'In the zone', 'Deep roots', 'Unbroken focus'],
)
series(
  3,
  4,
  'tasks',
  'Finish # task(s) with recorded study time.',
  [1, 5, 25, 100],
  ['First check', 'Neat stack', 'List keeper', 'A hundred stories'],
)
series(
  4,
  5,
  'subjects',
  'Record study in # subject(s).',
  [1, 2, 4, 8],
  ['A new path', 'Fork in the road', 'Pathfinder', 'Atlas maker'],
)
series(
  5,
  6,
  'friends',
  'Collect # companions.',
  [2, 3, 5, species.length],
  ['First hatch', 'Cosy trio', 'Full house', 'Every friend'],
)
series(6, 7, 'bond', 'Reach friendship level #.', [3, 5], ['Kindred spirits', 'Best friends'])
series(
  6,
  7,
  'closest',
  'Reach maximum friendship with # companions.',
  [2, 3, species.length],
  ['Two of a kind', 'Close circle', 'Family portrait'],
)
series(
  7,
  8,
  'eaten',
  'Feed Snorlax # berry(s).',
  [1, 50, 120, 360],
  ['First bite', 'Picnic time', 'Berry feast', 'Grand banquet'],
)
for (const b of badges) b.description = b.description.replace('berrys', 'berries')
series(
  7,
  9,
  'size',
  'Grow Snorlax to size #.',
  [2, 3, 4, 5],
  ['A little bigger', 'Snug meadow', 'Big dreams', 'Gentle giant'],
)
series(
  7,
  10,
  'decor',
  'Unlock # study-hour decoration(s).',
  [1, 5, 9],
  ['Gardener', 'Green thumb', 'Golden grove'],
)
series(
  8,
  5,
  'partners',
  'Study with # different companions.',
  [2, 4, species.length],
  ['New horizons', 'Adventurers', 'Wandering stars'],
)
series(
  8,
  0,
  'review',
  'Spend # minute(s) in Review phases.',
  [5, 60, 600],
  ['Look back', 'Second look', 'Time traveller'],
)
series(
  8,
  9,
  'routines',
  'Finish # saved routine(s).',
  [1, 10, 50],
  ['New route', 'Trail map', 'Cartographer'],
)

export type Outfit = {
  avatar: string
  background: string
  border: string
  effect: string
  pin: string
  showcase: string[]
}
export type Profile = { name: string; notify: boolean; widget: boolean }
export const defaultLook: Outfit = {
  avatar: avatars[0],
  background: 'Orchard',
  border: 'Oak',
  effect: 'None',
  pin: 'None',
  showcase: [],
}
export type Objectives = {
  goals: number[]
  weekly?: number | null
  friends: number
  subjects: number
  tasks: number
  top: boolean
  routine: boolean
  review: boolean
  prep: boolean
}
export type Quest = {
  id: string
  period: 'daily' | 'weekly'
  date: string
  metric: string
  group: string
  label: string
  target: number
  difficulty: number
  gift?: string
}
export type ProgressQuest = Quest & { count: number; complete: boolean }
export type Notice = {
  id: number
  xp: number
  before: number
  rewards: { run?: string; title: string; badge?: string; berry: number; gift?: string; xp: number }[]
}
export type TrainerState = {
  date: string
  rest: boolean
  xp: number
  ms: number
  metrics: Record<string, number>
  profile: Profile
  look: Outfit
  owned: string[]
  unlocked: Record<string, string>
  quests: ProgressQuest[]
  replaced: boolean
  equipped: string
  favourite: string
  notice?: Notice
}
export type Change =
  | { op: 'replace'; id: string; date: string }
  | { op: 'seen'; id: number }
  | { op: 'profile'; value: Profile }
  | { op: 'look'; value: Outfit }
export type DemoAction = {
  op: 'simulate'
  action: 'new' | 'seasoned' | 'complete' | 'gain' | 'level' | 'many' | 'quest' | 'badge' | 'date'
  date?: string
}
export type TrainerCommand = {
  type: 'trainer'
  demo: boolean
  edit: Change | DemoAction | { op: 'open' } | { op: 'close' }
}
type Rule = [string, string, string, number, number, number] // metric, family, text, amount, difficulty, minimum capacity
export const dailyRules: Rule[] = [
  ['company', 'company', 'Share a minute with a companion', 1, 0, 0],
  ['minutes', 'time', 'Study for # min', 5, 0, 0],
  ['minutes', 'time', 'Study for # min', 15, 0, 0],
  ['minutes', 'time', 'Study for # min', 30, 1, 0],
  ['minutes', 'time', 'Study for # min', 45, 2, 0],
  ['sessions', 'finish', 'Finish # session', 1, 0, 0],
  ['sessions', 'finish', 'Finish # sessions', 2, 1, 0],
  ['sessions', 'finish', 'Finish # sessions', 3, 2, 0],
  ['focus', 'time', 'Spend # min in Focus', 10, 0, 0],
  ['focus', 'time', 'Spend # min in Focus', 25, 1, 0],
  ['focus', 'time', 'Spend # min in Focus', 50, 2, 0],
  ['longest', 'time', 'Study # min in one session', 15, 1, 0],
  ['longest', 'time', 'Study # min in one session', 30, 2, 0],
  ['routines', 'finish', 'Finish # saved routine', 1, 1, 1],
  ['subjects', 'subject', 'Study # subjects', 2, 2, 2],
  ['subjects', 'subject', 'Study a named subject', 1, 0, 1],
  ['tasks', 'task', 'Finish a task you studied for', 1, 1, 1],
  ['linked', 'task', 'Study on # different tasks', 2, 2, 2],
  ['top', 'task', 'Study on a Top 3 task', 1, 0, 1],
  ['partners', 'partner', 'Study with # companions', 2, 1, 2],
  ['review', 'phase', 'Study # min in Review', 1, 0, 1],
  ['review', 'phase', 'Study # min in Review', 10, 1, 1],
  ['prep', 'phase', 'Spend # min preparing', 1, 0, 1],
  ['goal', 'time', 'Meet your # min daily goal', 0, 2, 0],
  ['linked', 'task', 'Study on a linked task', 1, 0, 1],
  ['days', 'visit', 'Study for five minutes today', 1, 0, 0],
  ['longest', 'time', 'Study # min in one session', 5, 2, 0],
  ['focusDays', 'practice', 'Complete a Focus phase', 1, 1, 0],
  ['partnerMinutes', 'time', 'Study # min with one friend', 20, 1, 0],
  ['focusDays', 'practice', 'Complete # Focus phases', 2, 2, 0],
]
export const weeklyRules: Rule[] = [
  ['minutes', 'time', 'Study for # min', 90, 0, 0],
  ['goal', 'time', 'Meet your # min weekly goal', 0, 2, 0],
  ['days', 'days', 'Study 5 min on # days', 5, 1, 0],
  ['sessions', 'finish', 'Finish # sessions', 10, 2, 0],
  ['subjects', 'subject', 'Study # subjects', 3, 1, 3],
  ['tasks', 'task', 'Finish # tasks with study time', 5, 2, 5],
  ['partnerMinutes', 'time', 'Study # min with one friend', 180, 1, 0],
  ['review', 'phase', 'Spend # min in Review', 30, 1, 1],
  ['routines', 'finish', 'Finish # saved routines', 3, 1, 1],
  ['partners', 'partner', 'Study with # companions', 2, 0, 2],
  ['linked', 'task', 'Study on # tasks', 2, 0, 2],
  ['focus', 'time', 'Spend # min in Focus', 60, 0, 0],
  ['focusDays', 'practice', 'Complete # Focus phases', 4, 0, 0],
  ['sessions', 'finish', 'Finish # sessions', 3, 1, 0],
]
const hash = (key: string) => {
  let n = 2166136261
  for (const c of key) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  return n >>> 0
}
export function generate(
  date: string,
  weekly: boolean,
  ctx: Objectives,
  excluded: Quest[] = [],
  owned: string[] = [],
) {
  const start = weekly ? monday(date) : date
  const remaining = ctx.goals.slice(weekday(date))
  const days = remaining.filter((n) => n > 0).length
  const goal = weekly
    ? Math.min(
        ctx.weekly ?? Infinity,
        remaining.reduce((a, b) => a + b, 0),
      )
    : ctx.goals[weekday(date)]
  const capacity: Record<string, number> = {
    partners: ctx.friends,
    subjects: ctx.subjects,
    tasks: ctx.tasks,
    linked: ctx.tasks,
    top: +ctx.top,
    routines: +ctx.routine,
    prep: +ctx.prep,
    review: +ctx.review,
  }
  const limit = Math.max(1, Math.min(goal, weekly ? balance.weeklyLimit : balance.dailyLimit))
  const rules = weekly ? weeklyRules : dailyRules
  const choices: Quest[] = []
  const gifts = weeklyGifts.filter((g) => !owned.includes(g))
  for (const [metric, group, text, n, d, need] of rules) {
    if (metric === 'company' && !excluded.length) continue
    if (need && capacity[metric] < need) continue
    if (
      metric === 'goal' &&
      (!goal ||
        goal > limit * 4 ||
        (weekly && (ctx.weekly ?? ctx.goals.reduce((a, b) => a + b, 0)) !== goal))
    )
      continue
    let target = metric === 'goal' ? goal : n
    if ((group === 'time' && metric !== 'goal') || metric === 'review') target = Math.min(limit, n)
    if (metric === 'days') {
      target = Math.min(n, days, Math.floor(limit / 5))
      if (!target) continue
    }
    if (['sessions', 'focusDays', 'routines'].includes(metric))
      target = Math.min(n, Math.max(1, Math.floor(limit / 10)))
    if (
      (!goal || (weekly && !days)) &&
      !['minutes', 'sessions', 'focusDays', 'focus', 'longest', 'company'].includes(metric)
    )
      continue

    const label = text
      .replace('#', String(target))
      .replace(/^Finish 1 sessions$/, 'Finish 1 session')
      .replace(/^Finish 1 saved routines$/, 'Finish 1 saved routine')
      .replace('Complete 1 Focus phases', 'Complete 1 Focus phase')
      .replace('on 1 days', 'on 1 day')
    const id = metric + '-' + n + '-' + d
    if (!excluded.some((q) => q.group === group || q.label === label))
      choices.push({
        id,
        period: weekly ? 'weekly' : 'daily',
        date: start,
        metric,
        group,
        label,
        target,
        difficulty: d,
      })
  }
  const result: Quest[] = []
  for (let i = 0; i < 3; i++) {
    const options = choices.filter(
      (q) =>
        !result.some(
          (r) =>
            r.group === q.group ||
            r.label === q.label ||
            (r.metric === 'days' && q.target === 5 && q.group === 'time') ||
            (q.metric === 'days' && r.target === 5 && r.group === 'time'),
        ),
    )
    const pool = options.filter((q) => q.difficulty === i)
    const sorted = (pool.length ? pool : options).sort((a, b) => hash(start + a.id) - hash(start + b.id))
    if (sorted[0]) result.push({ ...sorted[0], gift: weekly ? gifts[i] : undefined })
  }
  return result
}
