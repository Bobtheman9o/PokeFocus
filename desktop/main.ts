import {
  app,
  dialog,
  Menu,
  powerMonitor,
  BrowserWindow,
  ipcMain,
  screen,
  session,
  nativeImage,
  type Display,
} from 'electron'
import { join } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { read, celebrateMs, exitMs, type Command } from '../src/session'
import { desktopControls, restore } from './windows'
import { Study } from './study'
import { statistics } from './statistics'
import { Contact } from './contact'
import { Saves } from './storage'
import { desktopMs, deliveryMs, tripAge } from '../src/rewards'

const home = join(__dirname, '..')
let controls: ReturnType<typeof desktopControls> | undefined
let panel: BrowserWindow
let overlay: BrowserWindow
let study: Study
let closeStatistics: (() => void) | undefined
let contact: Contact
let saves: Saves
let ready = false
let photos = ''
let handoff: ReturnType<typeof setTimeout> | undefined
let compact: Electron.Rectangle | undefined
let expanded: Electron.Rectangle | undefined
const displays = () =>
  screen.getAllDisplays().map((d: Display, i) => ({
    id: d.id,
    name: i + 1 + ' · ' + (d.label || 'Display ' + (i + 1)),
    width: d.workArea.width,
    height: d.workArea.height,
    dpi: d.scaleFactor,
  }))

export function snapshot() {
  return study.snapshot(displays())
}

function persist(work: () => void) {
  try {
    work()
    study.error = null
  } catch (error) {
    console.error(error)
    study.error =
      'Could not save. Check free space and folder access, then try again. Your previous save is intact.'
  }
}

function sync() {
  if (study.settle(Date.now()) && !study.journal) layoutPanel()
  const view = snapshot()
  if (controls) view.windows = controls.info()
  const { windows, planner, trainer, review, ...desktop } = view
  if (desktop.context && planner?.privateTitles) desktop.context = { ...desktop.context, title: '' }
  const state = view.session
  for (const window of [panel, overlay]) {
    if (!window.isDestroyed()) window.webContents.send('snapshot', window === panel ? view : desktop)
  }
  clearTimeout(handoff)
  const now = Date.now()
  const t = read(state, now)
  const { trip, demo } = view.garden
  const travel = tripAge(trip, now)
  const carrying = travel < desktopMs
  if (carrying || (state.since !== null && !t.returned)) {
    const wait = carrying
      ? (desktopMs - travel) / trip!.rate
      : t.leaving
        ? exitMs - t.elapsed
        : t.complete
          ? t.duration + celebrateMs - t.elapsed
          : t.duration - t.elapsed
    handoff = setTimeout(
      () => {
        persist(() => study.checkpoint(Date.now()))
        sync()
      },
      Math.max(1, Math.ceil(wait)),
    )
  }
  if (!carrying && t.returned && view.context && !demo && travel < deliveryMs) {
    handoff = setTimeout(sync, Math.ceil((deliveryMs - travel) / trip!.rate) + 1)
  }
  if (carrying ? !demo && !state.visible : !state.visible || t.leaving || t.returned) overlay.hide()
  else if (ready) {
    if (!overlay.isVisible()) overlay.showInactive()
    if (!overlay.isAlwaysOnTop()) overlay.setAlwaysOnTop(true, 'pop-up-menu')
  }
  contact.sync(desktop)
}

function layoutPanel() {
  const area = screen.getDisplayMatching(panel.getBounds()).workArea
  const { session, library } = study
  if (study.journal) {
    const previous = compact ? panel.getBounds() : expanded
    if (!compact) compact = panel.getBounds()
    const bounds = previous ?? { width: 1020, height: 806 }
    const width = Math.min(bounds.width, area.width),
      height = Math.min(bounds.height, area.height - 8)
    panel.setResizable(true)
    panel.setMinimumSize(Math.min(420, area.width), Math.min(460, area.height - 8))
    panel.setBounds({
      width,
      height,
      x: Math.max(
        area.x,
        Math.min(previous?.x ?? Math.round(area.x + (area.width - width) / 2), area.x + area.width - width),
      ),
      y: Math.max(
        area.y,
        Math.min(
          previous?.y ?? Math.round(area.y + (area.height - height) / 2),
          area.y + area.height - height,
        ),
      ),
    })
    return
  }
  if (compact) {
    expanded = panel.getBounds()
    panel.setMinimumSize(0, 0)
    panel.setResizable(false)
  }
  const height = Math.min(
    session.mode === 40 ? 898 : session.mode ? 870 : library.tab === 'routines' ? 864 : 758,
    area.height - 12,
  )
  const width = Math.min(436, area.width)
  const { x, y } = compact ?? panel.getBounds()
  compact = undefined
  panel.setBounds({
    width,
    height,
    x: Math.max(area.x, Math.min(x, area.x + area.width - width)),
    y: Math.max(area.y, Math.min(y, area.y + area.height - height)),
  })
}
function layout() {
  contact.stop()
  study.display(displays(), screen.getPrimaryDisplay().id)
  const display =
    screen.getAllDisplays().find((d) => d.id === study.session.monitor) || screen.getPrimaryDisplay()
  overlay.setBounds(display.workArea)
  layoutPanel()
  sync()
}
export function dispatch(c: Command) {
  if (!c || typeof c !== 'object') return
  if (
    c.type === 'updates' ||
    c.type === 'tray' ||
    c.type === 'closePanel' ||
    c.type === 'windowPreference' ||
    c.type === 'folder'
  ) {
    controls?.handle(c)
    if (c.type === 'windowPreference') sync()
    return
  }
  if (
    app.isPackaged &&
    (c.type === 'mode' ||
      c.type === 'lab' ||
      c.type === 'photo' ||
      c.type === 'practice' ||
      c.type === 'demo' ||
      (c.type === 'environment' && c.value?.developer))
  )
    return
  if (c?.type === 'minimize') return panel.minimize()
  if (c?.type === 'quit') return app.quit()
  if (c?.type === 'photo') {
    if (
      !study.session.mode ||
      !(c.pixels instanceof Uint8ClampedArray) ||
      c.pixels.length !== 198 * 180 * 4
    )
      return
    try {
      // Only a fixed-size garden bitmap, never a renderer-supplied path.
      mkdirSync(photos, { recursive: true })
      const pixels = Buffer.from(c.pixels)
      for (let i = 0; i < pixels.length; i += 4) {
        const red = pixels[i]
        pixels[i] = pixels[i + 2]
        pixels[i + 2] = red
        pixels[i + 3] = 255
      }
      const file = 'garden-' + Date.now() + '.png'
      const pic = nativeImage.createFromBitmap(pixels, { width: 198, height: 180 })
      writeFileSync(join(photos, file), pic.toPNG(), { flag: 'wx' })
      panel.webContents.send('photo', file)
    } catch {
      panel.webContents.send('photo', null)
    }
    return
  }
  const journal = study.journal,
    old = study.session,
    tab = study.library.tab
  persist(() => study.dispatch(c, Date.now(), displays()))
  if (journal && !study.journal) closeStatistics?.()
  if (
    journal !== study.journal ||
    (!study.journal &&
      (old.mode !== study.session.mode ||
        tab !== study.library.tab ||
        old.monitor !== study.session.monitor ||
        !!old.routine !== !!study.session.routine))
  )
    layout()
  else sync()
}

function setup(root: string, cursor?: () => Electron.Point) {
  photos = join(root, 'photos')
  const display = screen.getPrimaryDisplay()
  try {
    saves = new Saves(join(root, 'data'), display.id)
    study = new Study(saves)
    study.display(displays(), display.id)
  } catch (e) {
    console.error(e)
    dialog.showErrorBox(
      'PokéFocus could not open your saves',
      app.isPackaged
        ? 'Your save was not reset. Quit PokéFocus and check %LOCALAPPDATA%\\PokeFocus\\data. See README.txt beside PokeFocus.exe for backup recovery.'
        : 'Check folder access and free space. Existing data was not reset. See README.md for backup recovery.',
    )
    app.quit()
    return
  }
  const autosave = setInterval(() => {
    if (!study.session.mode && (study.session.since === null || !study.snapshot([]).active)) {
      let changed = false
      try {
        changed = study.rollover(Date.now())
      } catch {
        study.error = 'Could not refresh today’s quests.'
      }
      if (changed) sync()
    }
    if (study.session.since === null || (study.session.mode && !study.journal)) return
    const before = study.error
    const active = snapshot().active
    if (!active) return
    persist(() => study.checkpoint(Date.now()))
    if (study.error !== before || !snapshot().active || study.journal) sync()
  }, 5000)
  app.once('will-quit', () => {
    clearTimeout(handoff)
    clearInterval(autosave)
    try {
      try {
        study.checkpoint(Date.now())
      } finally {
        saves.close()
      }
    } catch (e) {
      console.error(e)
      dialog.showErrorBox(
        'PokéFocus save warning',
        'Could not finish saving or backing up. Reopen to check the last saved position. See the included readme for recovery.',
      )
    }
  })
  const webPreferences = {
    preload: join(__dirname, 'preload.cjs'),
    contextIsolation: true,
    sandbox: true,
    devTools: !app.isPackaged,
    nodeIntegration: false,
    webSecurity: true,
  }
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, done) => done(false))
  panel = new BrowserWindow({
    title: 'PokéFocus',
    icon: join(home, 'packaging', 'mark.png'),
    width: 436,
    height: Math.min(758, display.workArea.height - 12),
    show: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    frame: false,
    backgroundColor: '#fff5da',
    autoHideMenuBar: true,
    webPreferences,
  })
  overlay = new BrowserWindow({
    ...display.workArea,
    title: 'PokéFocus companion',
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    thickFrame: false,
    webPreferences: { ...webPreferences, backgroundThrottling: false },
  })
  overlay.setIgnoreMouseEvents(true)
  overlay.on('page-title-updated', (e) => e.preventDefault())
  for (const win of [panel, overlay]) {
    win.removeMenu()
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.webContents.on('will-navigate', (e) => e.preventDefault())
    win.webContents.on('will-attach-webview', (e) => e.preventDefault())
    win.webContents.on('render-process-gone', () => app.quit())
  }
  closeStatistics = statistics(panel, root, study, saves)
  let exporting = false
  ipcMain.handle('card-export', async (event, pixels: unknown) => {
    if (
      exporting ||
      !study.training ||
      event.sender !== panel.webContents ||
      event.senderFrame !== panel.webContents.mainFrame ||
      !(pixels instanceof Uint8ClampedArray) ||
      pixels.length !== 960 * 600 * 4
    )
      return 'Unavailable'
    exporting = true
    try {
      const file = await dialog.showSaveDialog(panel, {
        title: 'Export Trainer Card',
        defaultPath: 'PokeFocus-Trainer.png',
        filters: [{ name: 'PNG', extensions: ['png'] }],
      })
      if (file.canceled || !file.filePath) return 'Cancelled'
      if (!file.filePath.toLowerCase().endsWith('.png') || file.filePath.startsWith('\\\\'))
        return 'Choose a local PNG'
      const data = Buffer.from(pixels)
      for (let i = 0; i < data.length; i += 4) {
        const red = data[i]
        data[i] = data[i + 2]
        data[i + 2] = red
        data[i + 3] = 255
      }
      writeFileSync(file.filePath, nativeImage.createFromBitmap(data, { width: 960, height: 600 }).toPNG())
      return 'Card saved'
    } catch {
      return 'Could not save this image'
    } finally {
      exporting = false
    }
  })
  if (app.isPackaged) {
    controls = desktopControls(
      panel,
      root,
      snapshot,
      dispatch,
      () => compact ?? panel.getNormalBounds(),
      sync,
    )
    if (controls.x !== undefined && controls.y !== undefined) {
      panel.setPosition(controls.x, controls.y)
      layoutPanel()
    }
    powerMonitor.on('suspend', () => {
      if (read(study.session, Date.now()).running) dispatch({ type: 'pause' })
    })
    powerMonitor.on('resume', layout)
    panel.on('query-session-end', () => persist(() => study.checkpoint(Date.now())))
  }
  panel.on('closed', () => app.quit())
  function showDelivery() {
    study.replay(Date.now())
    sync()
  }
  panel.on('show', () => {
    if (controls) showDelivery()
  })
  panel.once('ready-to-show', () => {
    panel.show()
    if (!controls) showDelivery()
  })
  // Chromium can keep reporting a visible document while Windows minimises it.
  panel.on('minimize', () => panel.webContents.send('panel-minimized', true))
  panel.on('restore', () => {
    panel.webContents.send('panel-minimized', false)
    showDelivery()
  })
  screen.on('display-added', layout)
  screen.on('display-removed', layout)
  screen.on('display-metrics-changed', layout)
  ipcMain.on('ready', (event) => {
    // At launch the canvas is empty until the garden handoff. Its IPC
    // subscription is a reliable readiness signal even before first paint.
    if (event.sender === overlay.webContents) {
      ready = true
      layout()
    } else if (event.sender === panel.webContents) sync()
  })
  ipcMain.on('command', (event, c: Command) => {
    if (event.sender !== panel.webContents || event.senderFrame !== panel.webContents.mainFrame) return
    dispatch(c)
  })
  const file = join(home, 'dist', 'index.html')
  contact = new Contact(panel, overlay, file, webPreferences, dispatch, cursor)
  app.once('before-quit', () => contact.stop())
  void overlay.loadFile(file, { hash: 'overlay' })
  void panel.loadFile(file)
}
export function launch(root: string, cursor?: () => Electron.Point) {
  const profile = join(root, 'profile')
  mkdirSync(profile, { recursive: true })
  app.setPath('userData', profile)
  app.setPath('sessionData', profile)
  app.setAppUserModelId(app.isPackaged ? 'PokeFocus.Study' : 'Pokefocus.Companion')
  app.setName('PokéFocus')
  if (!app.requestSingleInstanceLock()) app.quit()
  else {
    app.on('second-instance', () => {
      if (!panel || panel.isDestroyed()) return
      restore(panel)
    })
    app
      .whenReady()
      .then(() => {
        Menu.setApplicationMenu(null)
        setup(root, cursor)
      })
      .catch(() => {
        dialog.showErrorBox(
          'PokéFocus',
          'Unable to open the desktop window. Check the extracted folder and try again.',
        )
        app.quit()
      })
  }
}
