import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Worker } from 'node:worker_threads'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { once } from 'node:events'
import { buildSync } from 'esbuild'
import { Saves } from '../desktop/storage'
import { day, shift } from '../src/planner'
import { initialQuery, type Query, type Report } from '../src/statistics'

test('10,000 SQLite sessions in the production worker, paging, cached results and invalidation', async (t) => {
  const root = resolve('.local', 'tests')
  mkdirSync(root, { recursive: true })
  const dir = mkdtempSync(join(root, 'large-')),
    path = join(dir, 'study.sqlite')
  new Saves(dir, 1).close()
  const db = new DatabaseSync(path)
  t.after(() => db.close())
  const run = db.prepare("INSERT INTO runs VALUES(?,?,?,'{\"minutes\":25}',1500000,'completed')")
  const context = db.prepare("INSERT INTO run_context VALUES(?,'','','{}',0)")
  const phase = db.prepare("INSERT INTO phases VALUES(?,0,'Focus','Timer',1500000,1500000,'completed')")
  const span = db.prepare("INSERT INTO productive VALUES(?,0,0,0,'Focus',?,?,?,1500000)")
  const receipt = db.prepare('INSERT INTO harvests VALUES(?,25,5,1)')
  const partner = db.prepare("INSERT INTO run_partners VALUES(?,'pikachu')")
  db.exec('BEGIN')
  const now = Date.now()
  for (let i = 0; i < 10000; i++) {
    const date = shift(day(now), Math.floor(i / 4) - 2500)
    const stamp = new Date(date + 'T09:00:00').getTime() + (i % 4) * 3600000
    const id = 'run-' + i
    run.run(id, stamp, stamp + 1500000)
    context.run(id)
    phase.run(id)
    span.run(id, stamp, date, -new Date(stamp).getTimezoneOffset())
    receipt.run(id)
    partner.run(id)
  }
  db.exec('UPDATE garden SET berries=50000;COMMIT')
  const file = join(dir, 'worker.cjs')
  buildSync({ entryPoints: ['desktop/statWorker.ts'], bundle: true, platform: 'node', outfile: file })
  const worker = new Worker(file, { workerData: path })
  t.after(async () => {
    await worker.terminate()
  })
  let id = 0
  const read = async (changes: Partial<Query> = {}) => {
    const start = performance.now()
    const query: Query = {
      ...initialQuery('Real', now),
      period: 'All time',
      group: 'Month',
      view: 'History',
      ...changes,
    }
    const reply = once(worker, 'message')
    worker.postMessage({ id: ++id, command: { op: 'read', query } })
    const [{ reply: r }] = (await reply) as [{ reply: Report }]
    assert.equal(typeof r, 'object')
    return { r, ms: Math.round(performance.now() - start) }
  }
  const cold = await read(),
    hot = await read()
  assert.equal(cold.r.summary.ms, 15000000000)
  assert.equal(cold.r.summary.berries, 50000)
  assert.equal(cold.r.summary.completed, 10000)
  assert.equal(cold.r.matches, 10000)
  assert.equal(cold.r.history.length, 20)
  assert.deepEqual(hot.r.summary, cold.r.summary)
  const page = await read({ page: 499 })
  assert.equal(page.r.history.at(-1)?.entry.id, 'run-0')
  const filtered = await read({ period: 'Last 7 days', partner: 'pikachu' })
  assert.equal(filtered.r.summary.ms, 36000000)
  assert.equal(filtered.r.summary.completed, 24)
  db.exec('UPDATE garden SET eaten=1,berries=49999')
  const changed = await read({ period: 'Last 7 days', partner: 'pikachu' })
  assert.equal(changed.r.eaten, 1)
  assert.equal(changed.r.inventory, 49999)
  console.log('10k worker ms', { cold: cold.ms, repeat: hot.ms, lastPage: page.ms, filtered: filtered.ms })
})
