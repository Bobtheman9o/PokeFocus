import { build, Platform, Arch } from 'electron-builder'
import { build as render } from 'vite'
import { build as bundle } from 'esbuild'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import {
  rmSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  readdirSync,
  statSync,
  createWriteStream,
  mkdtempSync,
} from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { createHash } from 'node:crypto'
import { NtExecutable, NtExecutableResource, Resource, Data } from 'resedit'
import { listPackage } from '@electron/asar'
import { flipFuses, FuseVersion, FuseV1Options as Fuse } from '@electron/fuses'
import yazl from 'yazl'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const { name, productName, version, main } = require('../package.json')
const runtime = dirname(require('electron'))
const electronVersion = require('electron/package.json').version
assert.equal(process.platform, 'win32')
assert.equal(process.arch, 'x64')
assert.equal(readFileSync(join(runtime, 'version'), 'utf8').trim(), electronVersion)
const output = resolve('release')
mkdirSync(output, { recursive: true })
const stage = mkdtempSync(join(output, 'stage-'))
const root = join(output, 'win-unpacked')
function files(folder) {
  return readdirSync(folder, { recursive: true })
    .filter((file) => statSync(join(folder, file)).isFile())
    .sort()
}
function copy(file, dest) {
  mkdirSync(dirname(dest), { recursive: true })
  copyFileSync(file, dest)
}
// Build a tiny application directory. No repository-wide file patterns or external node_modules.
writeFileSync(
  join(stage, 'package.json'),
  JSON.stringify({
    name,
    productName,
    version,
    main,
    description: 'Offline desktop study timer and garden',
  }),
)
await render({ mode: 'portable', build: { outDir: join(stage, 'dist') } })
for (const file of files(join(stage, 'dist'))) {
  if (/^assets[\\/]baseline-.*\.png$/.test(file)) {
    // Vite emits this URL from the inspector even when the viewer is removed.
    rmSync(join(stage, 'dist', file))
    continue
  }
  assert(/^(index\.html|assets[\\/][^\\/]+\.(js|css|woff2?|png))$/.test(file), file)
}
for (const file of ['mark.png', 'tray.png']) copy('packaging/' + file, join(stage, 'packaging', file))
await bundle({
  entryPoints: {
    main: 'desktop/start.ts',
    preload: 'desktop/preload.ts',
    statWorker: 'desktop/statWorker.ts',
  },
  bundle: true,
  format: 'cjs',
  platform: 'node',
  external: ['electron'],
  outExtension: { '.js': '.cjs' },
  outdir: join(stage, 'build'),
  minify: true,
  define: { 'process.env.POKEFOCUS_PACKAGE': '"yes"' },
})
for (const file of files(stage).filter((f) => /\.c?js$/.test(f))) {
  const contents = readFileSync(join(stage, file), 'utf8')
  for (const marker of [
    process.cwd(),
    process.cwd().replaceAll('\\', '/'),
    'Revise momentum and collisions',
    'Momentum questions',
    'Animation viewer',
    'Study planner demo',
    'assets/baseline-',
  ])
    assert(!contents.includes(marker), file + ' includes ' + marker)
}
await build({
  targets: Platform.WINDOWS.createTarget('dir', Arch.x64),
  publish: 'never',
  config: {
    appId: 'PokeFocus.Study',
    productName: 'PokeFocus',
    directories: { app: stage, output, buildResources: 'packaging' },
    electronVersion,
    electronDist: runtime,
    electronLanguages: ['en-US', 'en-GB'],
    beforeBuild: async () => false,
    asar: true,
    asarUnpack: ['build/statWorker.cjs'],
    win: { signAndEditExecutable: false },
    files: ['build/**', 'dist/**', 'packaging/**', 'package.json', '!node_modules/**'],
  },
})
// A custom electronDist includes the sample app and its own version marker.
for (const extra of ['resources/default_app.asar', 'version']) rmSync(join(root, extra), { force: true })
const exePath = join(root, 'PokeFocus.exe')
const exe = NtExecutable.from(readFileSync(exePath))
const res = NtExecutableResource.from(exe)
assert(res.entries.some((e) => e.type === 'INTEGRITY'))
const ico = Data.IconFile.from(readFileSync('packaging/PokeFocus.ico'))
assert.equal(ico.icons.length, 7)
for (const group of Resource.IconGroupEntry.fromEntries(res.entries))
  Resource.IconGroupEntry.replaceIconsForResource(
    res.entries,
    group.id,
    group.lang,
    ico.icons.map((icon) => icon.data),
  )
const v = Resource.VersionInfo.fromEntries(res.entries)[0]
const [major, minor, patch] = version.split('-')[0].split('.').map(Number)
for (const lang of v.getAllLanguagesForStringValues()) {
  v.removeAllStringValues(lang)
  v.setFileVersion(major, minor, patch, 0, lang.lang)
  v.setProductVersion(major, minor, patch, 0, lang.lang)
  v.setStringValues(lang, {
    FileDescription: productName,
    ProductName: productName,
    InternalName: name,
    OriginalFilename: 'PokeFocus.exe',
    FileVersion: version,
    ProductVersion: version,
  })
}
v.outputToResourceEntries(res.entries)
res.outputResource(exe)
writeFileSync(exePath, Buffer.from(exe.generate()))
await flipFuses(exePath, {
  version: FuseVersion.V1,
  [Fuse.RunAsNode]: false,
  [Fuse.EnableNodeOptionsEnvironmentVariable]: false,
  [Fuse.EnableNodeCliInspectArguments]: false,
  [Fuse.EnableEmbeddedAsarIntegrityValidation]: true,
  [Fuse.OnlyLoadAppFromAsar]: true,
})
const licenses = join(root, 'LICENSES')
for (const dep of [
  'react',
  'react-dom',
  'scheduler',
  'semver',
  '@fontsource/nunito',
  '@fontsource/jersey-10',
  '@fontsource/press-start-2p',
])
  copy('node_modules/' + dep + '/LICENSE', join(licenses, dep.split('/').at(-1) + '.txt'))
copy('packaging/Credits.txt', join(licenses, 'Credits.txt'))
writeFileSync(
  join(root, 'README.txt'),
  readFileSync('packaging/README.txt', 'utf8').replace('@VERSION@', version),
)
const assets = files(join(stage, 'dist', 'assets'))
const html = readFileSync(join(stage, 'dist', 'index.html'), 'utf8')
for (const ext of ['.js', '.css']) {
  const names = assets.filter((s) => s.endsWith(ext))
  assert.equal(names.length, 1)
  assert(html.includes('assets/' + names[0]))
}
const styles = readFileSync(
  join(
    stage,
    'dist',
    'assets',
    assets.find((s) => s.endsWith('.css')),
  ),
  'utf8',
)
for (const asset of assets) {
  assert(
    /^(index-[\w-]+\.(js|css)|(jersey-10|nunito|press-start-2p)-latin-\d+-normal-[\w-]+\.woff2?)$/.test(
      asset,
    ),
    asset,
  )
  if (/\.woff2?$/.test(asset)) assert(styles.includes(asset))
}
for (const font of ['jersey-10', 'nunito', 'press-start-2p'])
  assert(assets.some((s) => s.startsWith(font + '-latin-') && s.endsWith('.woff2')))
for (const file of files(stage).filter((f) => /\.(?:c?js|html|json|css)$/.test(f))) {
  const contents = readFileSync(join(stage, file), 'utf8')
  assert(
    !/(?:github_pat_|gh[pousr]_)[a-zA-Z0-9_]{24,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|_authToken\s*=|sourceMappingURL=/.test(
      contents,
    ),
    'Sensitive or development content in ' + file,
  )
}
const allowed = files(stage).map((s) => s.replaceAll('\\', '/'))
const entries = listPackage(join(root, 'resources/app.asar'), {}).map((s) =>
  s.replaceAll('\\', '/').slice(1),
)
assert.deepEqual(entries.filter((x) => x.includes('.')).sort(), allowed.sort())
assert.equal(dirname(stage), output)
rmSync(stage, { recursive: true })
const contents = files(root)
for (const file of contents)
  assert(!/default_app|\.map$|\.sqlite|\.env$|\.pdb$|\.cmd$|\.bat$|\.ps1$|electron\.exe$/i.test(file), file)
console.log('Verified', allowed.length, 'application files.', contents.length, 'distribution files.', root)
if (process.argv.includes('--zip')) {
  const zip = new yazl.ZipFile()
  const filename = 'PokeFocus-v' + version + '-Windows-x64.zip'
  const stream = pipeline(zip.outputStream, createWriteStream(join(output, filename)))
  for (const file of contents)
    zip.addFile(join(root, file), 'PokeFocus/' + file.replaceAll('\\', '/'), {
      mtime: new Date(2020, 0, 1),
      forceDosTimestamp: true,
    })
  zip.end()
  await stream
  const hash = createHash('sha256')
    .update(readFileSync(join(output, filename)))
    .digest('hex')
  const record = hash + '  ' + filename + '\n'
  writeFileSync(join(output, filename + '.sha256'), record)
  writeFileSync(join(output, 'SHA256SUMS.txt'), record)
  console.log(filename, hash)
}
