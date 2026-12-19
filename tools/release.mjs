import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { prerelease, valid } from 'semver'

const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const { version } = json('package.json')
const lock = json('package-lock.json')
assert(
  typeof version === 'string' && version.length <= 64 && valid(version) === version,
  'Expected an exact semantic version without a prefix or build metadata',
)
assert.equal(lock.version, version, 'Lockfile version mismatch')
assert.equal(lock.packages[''].version, version, 'Root package version mismatch')
assert(
  version
    .split('-')[0]
    .split('.')
    .every((n) => Number(n) <= 65535),
  'Windows version components must fit in 16 bits',
)
const tag = 'v' + version
if (process.env.GITHUB_REF_TYPE === 'tag')
  assert.equal(process.env.GITHUB_REF_NAME, tag, 'Tag and package version differ')
if (process.argv[2] === '--tag') assert.equal(process.argv[3], tag, 'Tag and package version differ')
const template = readFileSync('.github/release-template.md', 'utf8')
for (const field of ['@VERSION@', '@CHANGES@'])
  assert(template.includes(field), 'Missing release template field ' + field)
if (process.env.GITHUB_OUTPUT)
  writeFileSync(
    process.env.GITHUB_OUTPUT,
    'tag=' + tag + '\nprerelease=' + Boolean(prerelease(version)) + '\n',
    { flag: 'a' },
  )
console.log('Verified ' + tag)
