import type { DatabaseSync } from 'node:sqlite'
import {
  firstEgg,
  incubation,
  nickname,
  species,
  starterId,
  rarities,
  type Rarity,
  type BookAction,
  type Collection,
} from '../src/collection'

// Version 4. A single egg row becomes the immutable hatch receipt. Acknowledging
// the discovery only changes its seen flag. The partial index also enforces
// the one-egg limit if more species are added.
export const collectionSchema = `
 CREATE TABLE friends (
   id TEXT PRIMARY KEY, nickname TEXT NOT NULL DEFAULT '', favourite INTEGER NOT NULL DEFAULT 0,
   obtained INTEGER NOT NULL, minutes INTEGER NOT NULL DEFAULT 0 CHECK(minutes>=0),
   sessions INTEGER NOT NULL DEFAULT 0 CHECK(sessions>=0)
 );
 CREATE TABLE equipment (id INTEGER PRIMARY KEY CHECK(id=1), partner TEXT NOT NULL REFERENCES friends(id));
 CREATE TABLE eggs (
   id INTEGER PRIMARY KEY, rarity TEXT NOT NULL,target INTEGER NOT NULL CHECK(target>0),
   minutes INTEGER NOT NULL DEFAULT 0 CHECK(minutes BETWEEN 0 AND target), species TEXT NOT NULL,
   result TEXT UNIQUE REFERENCES friends(id), hatched INTEGER, seen INTEGER NOT NULL DEFAULT 0
 );
 CREATE UNIQUE INDEX one_egg ON eggs((1)) WHERE result IS NULL;
 CREATE TABLE run_partners (
   run_id TEXT PRIMARY KEY REFERENCES runs(id), partner TEXT NOT NULL REFERENCES friends(id)
 );`

export function startCollection(db: DatabaseSync) {
  const hatchling = species.find((d) => d.id === firstEgg && d.unlock === 'egg')
  if (!hatchling || hatchling.rarity === 'Starter') throw Error('Missing first egg')
  db.prepare('INSERT INTO friends(id,obtained) VALUES (?,?)').run(starterId, Date.now())
  db.prepare('INSERT INTO equipment VALUES(1,?)').run(starterId)
  db.prepare("INSERT INTO run_partners SELECT id,? FROM runs WHERE status='active'").run(starterId)
  db.prepare('INSERT INTO eggs(rarity,target,species) VALUES(?,?,?)').run(
    hatchling.rarity,
    incubation[hatchling.rarity],
    hatchling.id,
  )
}
export function loadCollection(db: DatabaseSync): Collection {
  const friends = db
    .prepare('SELECT * FROM friends ORDER BY rowid')
    .all()
    .map((row) => ({
      id: String(row.id),
      nickname: String(row.nickname),
      obtained: Number(row.obtained),
      favourite: !!row.favourite,
      minutes: Number(row.minutes),
      sessions: Number(row.sessions),
    }))
  const equipped = String(db.prepare('SELECT partner FROM equipment WHERE id=1').get()?.partner)
  if (!friends.some((f) => f.id === equipped) || friends.some((f) => !species.some((d) => d.id === f.id)))
    throw Error('Unknown companion')
  const row = db.prepare('SELECT * FROM eggs WHERE result IS NULL').get()
  const found = db
    .prepare('SELECT * FROM eggs WHERE result IS NOT NULL AND seen=0 ORDER BY id LIMIT 1')
    .get()
  if (
    row &&
    (!rarities.includes(row.rarity as Rarity) ||
      !species.some((d) => d.id === row.species && d.unlock === 'egg'))
  )
    throw Error('Unknown egg')
  return {
    friends,
    equipped,
    practice: false,
    egg: row
      ? {
          id: Number(row.id),
          species: String(row.species),
          rarity: row.rarity as Rarity,
          minutes: Number(row.minutes),
          target: Number(row.target),
        }
      : null,
    discovery: found
      ? { egg: Number(found.id), rarity: found.rarity as Rarity, result: String(found.result), started: 0 }
      : null,
  }
}

// Executed only after a new harvest row has been inserted in the same
// transaction. A fraction of a berry still counts for both systems.
export function studyTogether(db: DatabaseSync, run: string, minutes: number) {
  const result = db
    .prepare(
      'UPDATE friends SET minutes=minutes+?,sessions=sessions+1 WHERE id=(SELECT partner FROM run_partners WHERE run_id=?)',
    )
    .run(minutes, run)
  if (result.changes !== 1) throw Error('Missing study partner')
  db.prepare('UPDATE eggs SET minutes=min(target,minutes+?) WHERE result IS NULL').run(minutes)
}

export function changeBook(db: DatabaseSync, c: BookAction, now: number) {
  if (c.type === 'incubate') {
    const choice = species.find((d) => d.id === c.id && d.unlock === 'egg')
    if (!choice || choice.rarity === 'Starter') return
    // The target comes from the registry. A stale selection must never
    // replace a warming egg or repeat a completed discovery.
    db.prepare(
      `INSERT INTO eggs(rarity,target,species)
      SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM eggs WHERE result IS NULL OR seen=0)
      AND NOT EXISTS (SELECT 1 FROM friends WHERE id=?)`,
    ).run(choice.rarity, incubation[choice.rarity], choice.id, choice.id)
    return
  }
  if (c.type === 'hatch') {
    if (!Number.isSafeInteger(c.egg)) return
    const egg = db.prepare('SELECT * FROM eggs WHERE id=? AND result IS NULL AND minutes=target').get(c.egg)
    if (!egg || !species.some((d) => d.id === egg.species && d.unlock === 'egg' && d.rarity === egg.rarity))
      return
    db.prepare('INSERT INTO friends(id,obtained) VALUES(?,?)').run(egg.species, now)
    db.prepare('UPDATE eggs SET result=species,hatched=? WHERE id=?').run(now, c.egg)
    return
  }
  if (c.type === 'welcome') {
    const name = nickname(c.value)
    if (name === null || typeof c.equip !== 'boolean' || !Number.isSafeInteger(c.egg)) return
    const found = db
      .prepare('SELECT result FROM eggs WHERE id=? AND result IS NOT NULL AND seen=0')
      .get(c.egg)
    if (!found) return
    db.prepare('UPDATE friends SET nickname=? WHERE id=?').run(name, found.result)
    if (c.equip) db.prepare('UPDATE equipment SET partner=? WHERE id=1').run(found.result)
    db.prepare('UPDATE eggs SET seen=1 WHERE id=?').run(c.egg)
    return
  }
  if (typeof c.id !== 'string' || !db.prepare('SELECT 1 FROM friends WHERE id=?').get(c.id)) return
  if (c.type === 'equip') db.prepare('UPDATE equipment SET partner=? WHERE id=1').run(c.id)
  if (c.type === 'favourite') db.prepare('UPDATE friends SET favourite=1-favourite WHERE id=?').run(c.id)
  if (c.type === 'nickname') {
    const name = nickname(c.value)
    if (name !== null) db.prepare('UPDATE friends SET nickname=? WHERE id=?').run(name, c.id)
  }
}
