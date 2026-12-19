import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
assert.equal(process.env.TAG, 'v' + version)
const template = readFileSync('.github/release-template.md', 'utf8')
const changes = readFileSync('release/changes.md', 'utf8').trim()
assert(changes, 'Missing generated notes')
writeFileSync(
  'release/notes.md',
  template.replaceAll('@VERSION@', version).replace('@CHANGES@', () => changes),
)
