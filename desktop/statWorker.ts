import { parentPort, workerData } from 'node:worker_threads'
import { DatabaseSync } from 'node:sqlite'
import { calculate } from './analytics'
import { readBook } from './statsData'
import { csv } from './statExports'
import { day } from '../src/planner'
import type { Book, StatRequest, Report } from '../src/statistics'

// This main-process worker has a single, fixed read-only save path. It never
// receives SQL or filenames from the renderer. Demo queries do not open it.
let db: DatabaseSync | undefined
let version = -1,
  book: Book | undefined,
  source = '',
  stamp = '',
  last = '',
  cached: Report | undefined
function load(c: StatRequest, now: number) {
  const q = c.query
  if (q.source === 'Real') {
    db ??= new DatabaseSync(workerData, { readOnly: true })
    db.exec('PRAGMA busy_timeout=1000;BEGIN')
    try {
      const v = Number(db.prepare('PRAGMA data_version').get()!.data_version)
      if (!book || source !== q.source || v !== version) {
        book = readBook(db, now)
        version = v
        cached = undefined
      }
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  } else if (!book || source !== q.source || stamp !== day(now)) {
    if (process.env.POKEFOCUS_PACKAGE === 'yes') throw Error('Demo unavailable')
    else {
      const { example }: typeof import('./statsDemo') = require('./statsDemo')
      book = example(q.source, now)
    }
    cached = undefined
  }
  stamp = day(now)
  source = q.source
  return book
}
function respond(c: StatRequest) {
  const now = Date.now(),
    data = load(c, now),
    q = c.query
  if (c.op === 'note') {
    if (q.source === 'Real') throw Error('Use main connection')
    const e = data.entries.find((x) => x.id === c.id && x.editable)
    if (!e) throw Error('Unknown reflection')
    e.note = c.note
    cached = undefined
    return 'Saved'
  }
  if (c.op === 'export' && c.kind !== 'Weekly report') {
    const report = calculate(
      data,
      {
        ...q,
        view: q.view === 'Weekly' ? 'Weekly' : 'History',
        search: q.view === 'History' ? q.search : '',
      },
      now,
      true,
    )
    return csv(report, c.kind, c.titles, c.notes)
  }
  const key = JSON.stringify(q) + Math.floor(now / 15000)
  if (!cached || key !== last) {
    cached = calculate(data, q, now)
    last = key
  }
  return cached
}
parentPort!.on('message', ({ id, command }) => {
  try {
    parentPort!.postMessage({ id, reply: respond(command) })
  } catch {
    parentPort!.postMessage({ id, reply: 'Could not read the study records.' })
  }
})
