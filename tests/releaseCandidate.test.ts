import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { Saves } from '../desktop/storage'
import { Study } from '../desktop/study'
import { species } from '../src/collection'
import { renderSprite } from '../src/companions'
import { cell, locate } from '../src/route'
import { initial } from '../src/session'

test('all route sizes stay within scaled work areas at integer physical pixels', () => {
  const poses = new Set<string>()
  for (const [w, h] of [
    [1366, 768],
    [1920, 1080],
    [2560, 1440],
    [3840, 2160],
  ])
    for (const dpi of [1, 1.25, 1.5, 2])
      for (const size of [1, 2, 3, 4]) {
        const monitor = {
          id: 1,
          name: 'Test',
          width: Math.floor(w / dpi),
          height: Math.floor(h / dpi) - 48,
          dpi,
        }
        const s = { ...initial(1), size, minutes: 1, since: 0 }
        for (let ms = 0; ms <= 60000; ms += 50) {
          const f = locate(s, monitor, ms)
          assert([f.scale, f.x, f.y].every(Number.isInteger))
          assert(f.x >= 0 && f.x + cell * f.scale <= monitor.width * dpi)
          assert(f.y >= 0 && f.y + cell * f.scale <= monitor.height * dpi)
          if (!poses.has(f.pose)) {
            poses.add(f.pose)
            for (const { id } of species) {
              const frame = renderSprite(id, f.pose, f.tick, f.leftWall, f.accent)
              assert.equal(frame.length, cell * cell)
              assert(frame.some((p) => p !== 0))
            }
          }
        }
      }
  for (const pose of ['Running', 'Climbing', 'Traversing', 'Descending', 'Wall turn', 'Landing'])
    assert(poses.has(pose), pose)
})

test('a late callback after all four phases and repeated checkpoints cannot pay twice', () => {
  mkdirSync('.local/tests', { recursive: true })
  const dir = mkdtempSync('.local/tests/final-')
  const now = new Date(2026, 6, 6, 12).getTime()
  const saves = new Saves(dir, 1, false, now)
  const app = new Study(saves)
  app.dispatch({ type: 'tab', value: 'routines' }, now, [])
  app.dispatch({ type: 'start' }, now, [])
  const later = now + 45 * 60000
  app.checkpoint(later)
  const first = app.snapshot([])
  assert.equal(first.review?.ms, 25 * 60000)
  assert.equal(first.review?.berries, 5)
  assert.equal(first.review?.restarted, false)
  for (let i = 0; i < 20; i++) app.checkpoint(later + i * 1000)
  assert.equal(app.snapshot([]).trainer?.xp, first.trainer?.xp)
  saves.close()
  const db = new DatabaseSync(join(dir, 'study.sqlite'), { readOnly: true })
  try {
    assert.deepEqual(
      db
        .prepare('SELECT elapsed_ms FROM phases ORDER BY ordinal')
        .all()
        .map((row) => row.elapsed_ms),
      [3, 17, 5, 5].map((n) => n * 60000),
    )
    assert.equal(db.prepare('SELECT count(*) n FROM harvests').get()!.n, 1)
  } finally {
    db.close()
  }
})
