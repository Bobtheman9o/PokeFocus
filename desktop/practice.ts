import {
  bonds,
  firstEgg,
  friend,
  incubation,
  nickname,
  practiceBook,
  rarities,
  type BookAction,
  type Collection,
  type PracticeAction,
} from '../src/collection'

// Practice deliberately has no reference to Saves. Its preview can hatch
// the same character from any shell, including unissued rarities.
export function preview(book: Collection, c: PracticeAction | BookAction, now: number): Collection {
  const egg = book.egg
  if (c.type === 'practice') {
    if (c.action === 'reset') return practiceBook(now)
    const value = c.value
    if (value === undefined || !Number.isInteger(value)) return book
    if (c.action === 'egg' && rarities[value]) {
      const rarity = rarities[value]
      return { ...book, egg: { id: (egg?.id ?? 0) + 1, rarity, minutes: 0, target: incubation[rarity] } }
    }
    if (c.action === 'percent' && egg && value >= 0 && value <= 100) {
      return { ...book, egg: { ...egg, minutes: (egg.target * value) / 100 } }
    }
    if (c.action === 'level' && bonds[value] !== undefined) {
      return {
        ...book,
        friends: book.friends.map((f) => (f.id === book.equipped ? { ...f, minutes: bonds[value] } : f)),
      }
    }
  } else if (c.type === 'hatch') {
    if (egg && egg.id === c.egg && egg.minutes >= egg.target)
      return { ...book, discovery: { egg: egg.id, rarity: egg.rarity, result: firstEgg, started: now } }
  } else if (c.type === 'welcome') {
    const name = nickname(c.value)
    if (book.discovery?.egg === c.egg && name !== null)
      return {
        ...book,
        discovery: null,
        equipped: c.equip ? firstEgg : book.equipped,
        friends: book.friends.map((f) => (f.id === firstEgg ? { ...f, nickname: name } : f)),
      }
  } else if (c.type === 'equip' && friend(book, c.id)) return { ...book, equipped: c.id }
  return book
}
