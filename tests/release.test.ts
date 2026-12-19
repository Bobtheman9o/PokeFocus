import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs'
import { resolve, join } from 'node:path'

function fixture(version: string, lock = version) {
  mkdirSync('.local/tests', { recursive: true })
  const cwd = resolve(mkdtempSync('.local/tests/release-'))
  mkdirSync(join(cwd, '.github'))
  mkdirSync(join(cwd, 'release'))
  copyFileSync('.github/release-template.md', join(cwd, '.github/release-template.md'))
  writeFileSync(join(cwd, 'package.json'), JSON.stringify({ version }))
  writeFileSync(
    join(cwd, 'package-lock.json'),
    JSON.stringify({ version: lock, packages: { '': { version: lock } } }),
  )
  return {
    cwd,
    run: (tag: string, script = 'release') =>
      spawnSync(process.execPath, [resolve('tools/' + script + '.mjs')], {
        cwd,
        env: {
          ...process.env,
          GITHUB_REF_TYPE: 'tag',
          GITHUB_REF_NAME: tag,
          GITHUB_OUTPUT: join(cwd, 'output'),
          TAG: tag,
        },
        encoding: 'utf8',
      }),
  }
}
test('holds releases with mismatched tags, invalid versions or stale lockfiles', () => {
  for (const [v, tag, lock] of [
    ['1.2.0', 'v1.1.0', '1.2.0'],
    ['01.0', 'v01.0', '01.0'],
    ['1.2.0', 'v1.2.0', '1.1.9'],
  ]) {
    const { run } = fixture(v, lock)
    assert.match(
      run(tag).stderr,
      /Tag and package version differ|Expected an exact semantic version|Lockfile version mismatch/,
    )
  }
})
for (const version of ['0.9.0-beta.2', '1.0.0', '1.10.0'])
  test('release metadata and editable notes for ' + version, () => {
    const { cwd, run } = fixture(version)
    const tag = 'v' + version
    const result = run(tag)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(
      readFileSync(join(cwd, 'output'), 'utf8'),
      'tag=' + tag + '\nprerelease=' + version.includes('-') + '\n',
    )
    writeFileSync(join(cwd, 'release/changes.md'), '- Improved garden controls')
    const generated = run(tag, 'release-notes')
    assert.equal(generated.status, 0, generated.stderr)
    const notes = readFileSync(join(cwd, 'release/notes.md'), 'utf8')
    assert(notes.includes('PokeFocus-' + tag + '-Windows-x64.zip'))
    assert(notes.includes('Improved garden controls'))
    assert(!notes.includes('@VERSION@') && !notes.includes('@CHANGES@'))
  })
