import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, mkdtempSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { join, resolve, dirname, relative } from 'node:path'
import { NtExecutable, NtExecutableResource, Resource } from 'resedit'
import { extractFile } from '@electron/asar'

const { version, productName } = JSON.parse(readFileSync('package.json', 'utf8'))
const name = 'PokeFocus-v' + version + '-Windows-x64.zip'
const zip = resolve('release', name)
const digest = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
const hash = digest(zip)
for (const record of [zip + '.sha256', 'release/SHA256SUMS.txt'])
  assert.equal(readFileSync(record, 'utf8').trim(), hash + '  ' + name)
const files = [
  'PokeFocus.exe',
  'README.txt',
  'LICENSE.electron.txt',
  'LICENSES.chromium.html',
  'chrome_100_percent.pak',
  'chrome_200_percent.pak',
  'd3dcompiler_47.dll',
  'dxcompiler.dll',
  'electron_wer.dll',
  'ffmpeg.dll',
  'icudtl.dat',
  'resources.pak',
  'snapshot_blob.bin',
  'v8_context_snapshot.bin',
  'vk_swiftshader_icd.json',
  'vk_swiftshader.dll',
  'vulkan-1.dll',
  'LICENSES/Credits.txt',
  'LICENSES/jersey-10.txt',
  'LICENSES/nunito.txt',
  'LICENSES/press-start-2p.txt',
  'LICENSES/react-dom.txt',
  'LICENSES/react.txt',
  'LICENSES/scheduler.txt',
  'LICENSES/semver.txt',
  'locales/en-GB.pak',
  'locales/en-US.pak',
  'resources/app.asar',
  'resources/app.asar.unpacked/build/statWorker.cjs',
]
const tar = join(process.env.SystemRoot, 'System32', 'tar.exe')
const entries = execFileSync(tar, ['-tf', relative(process.cwd(), zip)], { encoding: 'utf8' })
  .trim()
  .split(/\r?\n/)
assert.deepEqual(
  entries.sort(),
  files.map((f) => 'PokeFocus/' + f).sort(),
  'Missing or unexpected archive contents',
)
const base = resolve('.local')
mkdirSync(base, { recursive: true })
const tmp = mkdtempSync(join(base, 'verify-'))
try {
  execFileSync(tar, ['-xf', relative(process.cwd(), zip), '-C', relative(process.cwd(), tmp)])
  const folder = join(tmp, 'PokeFocus')
  for (const file of files) {
    const path = join(folder, file)
    assert(statSync(path).size > 0, file)
    assert.equal(digest(path), digest(join('release/win-unpacked', file)), file)
  }
  const exe = NtExecutable.from(readFileSync(join(folder, 'PokeFocus.exe')))
  const res = NtExecutableResource.from(exe)
  const info = Resource.VersionInfo.fromEntries(res.entries)[0]
  assert(info.getAllLanguagesForStringValues().length)
  for (const lang of info.getAllLanguagesForStringValues()) {
    const meta = info.getStringValues(lang)
    assert.equal(meta.ProductVersion, version)
    assert.equal(meta.FileVersion, version)
    assert.equal(meta.ProductName, productName)
    assert.equal(meta.OriginalFilename, 'PokeFocus.exe')
  }
  assert.equal(
    JSON.parse(extractFile(join(folder, 'resources/app.asar'), 'package.json').toString()).version,
    version,
  )
  console.log('Verified', files.length, 'extracted files, application metadata and SHA-256', hash)
} finally {
  assert.equal(dirname(tmp), base)
  rmSync(tmp, { recursive: true, force: true, maxRetries: 3 })
}
