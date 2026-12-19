// Data-only definitions are also used by the save layer. Runtime drawing
// functions live in the companion registry, outside the timer and storage.
export const incubation = { Common: 30, Uncommon: 60, Rare: 180, Epic: 360, Legendary: 720 }
export type Rarity = keyof typeof incubation
export const rarities = Object.keys(incubation) as Rarity[]
export const stages = [0, 25, 50, 75, 95, 100]
export const bonds = [0, 120, 300, 600, 1500]
export const level = (minutes: number) => bonds.filter((n) => minutes >= n).length
export const starterId = 'pikachu'
export const starterChoices = ['squirtle', 'charmander', 'bulbasaur']
export type Species = { id: string; name: string; rarity: Rarity | 'Starter'; unlock: 'starter' | 'egg' }
export const species: Species[] = [
  { id: starterId, name: 'Pikachu', rarity: 'Starter', unlock: 'starter' },
  { id: 'squirtle', name: 'Squirtle', rarity: 'Uncommon', unlock: 'egg' },
  { id: 'charmander', name: 'Charmander', rarity: 'Uncommon', unlock: 'egg' },
  { id: 'bulbasaur', name: 'Bulbasaur', rarity: 'Uncommon', unlock: 'egg' },
  { id: 'snivy', name: 'Snivy', rarity: 'Rare', unlock: 'egg' },
  { id: 'popplio', name: 'Popplio', rarity: 'Epic', unlock: 'egg' },
  { id: 'mew', name: 'Mew', rarity: 'Legendary', unlock: 'egg' },
]
export type Friend = {
  id: string
  nickname: string
  favourite: boolean
  obtained: number
  minutes: number
  sessions: number
}
export type Egg = { id: number; species: string; rarity: Rarity; minutes: number; target: number }
export type Discovery = { egg: number; rarity: Rarity; result: string; started: number }
export type Collection = {
  friends: Friend[]
  equipped: string
  egg: Egg | null
  discovery: Discovery | null
  practice: boolean
}
export const percent = (egg: Egg) => Math.min(100, Math.floor((100 * egg.minutes) / egg.target + 1e-8))
export const friend = (book: Collection, id: string) => book.friends.find((f) => f.id === id)
// Both the UI and the write transaction use the same eligibility and cost.
export function eggChoices(book: Collection) {
  const first = book.friends.length === 1
  return species.flatMap((d) => {
    if (
      (book.egg && book.egg.species !== d.id) ||
      d.rarity === 'Starter' ||
      friend(book, d.id) ||
      (first && !starterChoices.includes(d.id))
    )
      return []
    const rarity: Rarity = first ? 'Common' : d.rarity
    return [{ id: d.id, name: d.name, rarity }]
  })
}
export function nickname(value: string) {
  if (
    typeof value !== 'string' ||
    value.length > 20 ||
    /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(value)
  )
    return null
  return value.trim()
}
export type BookAction = { practice?: boolean } & (
  | { type: 'equip' | 'favourite' | 'incubate'; id: string }
  | { type: 'nickname'; id: string; value: string }
  | { type: 'hatch'; egg: number }
  | { type: 'welcome'; egg: number; value: string; equip: boolean }
)
export type PracticeAction = {
  type: 'practice'
  action: 'open' | 'back' | 'reset' | 'egg' | 'percent' | 'level' | 'lap'
  value?: number
}
export function practiceBook(now: number): Collection {
  return {
    friends: species.map(({ id }) => ({
      id,
      nickname: '',
      obtained: now,
      favourite: false,
      minutes: 0,
      sessions: 0,
    })),
    equipped: starterId,
    egg: { id: 1, species: starterChoices[0], rarity: 'Common', minutes: 0, target: incubation.Common },
    discovery: null,
    practice: true,
  }
}
