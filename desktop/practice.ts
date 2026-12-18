import {
  starterChoices,
  bonds,
  species,
  friend,
  incubation,
  nickname,
  practiceBook,
  rarities,
  type BookAction,
  type Collection,
  type PracticeAction,
} from '../src/collection'

// Practice deliberately has no reference to Saves. Prefer the selected
// companion for shared shell colours, e.g. the three Uncommon eggs.
export function preview(book: Collection, c: PracticeAction | BookAction, now: number): Collection {
  const egg = book.egg
  if (c.type === 'practice') {
    if (c.action === 'reset') return practiceBook(now)
    const value = c.value
    if (value === undefined || !Number.isInteger(value)) return book
    if (c.action === 'egg' && rarities[value]) {
      const rarity = rarities[value]
      const matches = species.filter((d) =>
        rarity === 'Common' ? starterChoices.includes(d.id) : d.rarity === rarity,
      )
      const result = matches.find((d) => d.id === book.equipped) ?? matches[0]
      return {
        ...book,
        egg: { id: (egg?.id ?? 0) + 1, species: result.id, rarity, minutes: 0, target: incubation[rarity] },
      }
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
      return { ...book, discovery: { egg: egg.id, rarity: egg.rarity, result: egg.species, started: now } }
  } else if (c.type === 'welcome') {
    const name = nickname(c.value)
    const result = book.discovery?.result
    if (result && book.discovery?.egg === c.egg && name !== null)
      return {
        ...book,
        discovery: null,
        equipped: c.equip ? result : book.equipped,
        friends: book.friends.map((f) => (f.id === result ? { ...f, nickname: name } : f)),
      }
  } else if (c.type === 'equip' && friend(book, c.id)) {
    const choice = species.find((d) => d.id === c.id)
    if (!choice || choice.rarity === 'Starter') return { ...book, equipped: c.id }
    return preview(
      { ...book, equipped: c.id },
      { type: 'practice', action: 'egg', value: rarities.indexOf(choice.rarity) },
      now,
    )
  }
  return book
}
