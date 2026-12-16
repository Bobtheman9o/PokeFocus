import { app, BrowserWindow, ipcMain, screen, session, type Display } from 'electron'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'
import { initial, update, read, celebrateMs, exitMs, type Command, type Session } from '../src/session'

const home = join(__dirname, '..')
const profile = join(home, '.local', 'profile')
mkdirSync(profile, { recursive: true })
app.setPath('userData', profile)
app.setAppUserModelId('Pokefocus.Companion')
app.setName('PokéFocus')

let panel: BrowserWindow
let overlay: BrowserWindow
let state: Session
let ready = false
let handoff: ReturnType<typeof setTimeout> | undefined
const displays = () =>
  screen.getAllDisplays().map((d: Display, i) => ({
    id: d.id,
    name: i + 1 + ' · ' + (d.label || 'Display ' + (i + 1)),
    width: d.workArea.width,
    height: d.workArea.height,
    dpi: d.scaleFactor,
  }))

function sync() {
  const snapshot = { session: state, monitors: displays() }
  for (const window of [panel, overlay]) {
    if (!window.isDestroyed()) window.webContents.send('snapshot', snapshot)
  }
  clearTimeout(handoff)
  const now = Date.now()
  const t = read(state, now)
  if (state.since !== null && !t.returned) {
    const wait = t.leaving ? exitMs - t.elapsed : t.duration + celebrateMs - t.elapsed
    handoff = setTimeout(sync, Math.ceil(wait))
  }
  if (!state.visible || t.leaving || t.returned) overlay.hide()
  else if (ready) {
    if (!overlay.isVisible()) overlay.showInactive()
    if (!overlay.isAlwaysOnTop()) overlay.setAlwaysOnTop(true, 'pop-up-menu')
  }
}

function layoutPanel() {
  const area = screen.getDisplayMatching(panel.getBounds()).workArea
  const height = Math.min(state.mode ? 870 : 708, area.height - 12)
  const width = Math.min(436, area.width)
  const { x, y } = panel.getBounds()
  panel.setBounds({
    width,
    height,
    x: Math.max(area.x, Math.min(x, area.x + area.width - width)),
    y: Math.max(area.y, Math.min(y, area.y + area.height - height)),
  })
}
function layout() {
  const display = screen.getAllDisplays().find((d) => d.id === state.monitor) || screen.getPrimaryDisplay()
  state = { ...state, monitor: display.id }
  overlay.setBounds(display.workArea)
  layoutPanel()
  sync()
}
export function dispatch(c: Command) {
  if (c?.type === 'minimize') return panel.minimize()
  if (c?.type === 'quit') return app.quit()
  const old = state
  state = update(state, c, Date.now(), displays())
  if (old.monitor !== state.monitor || !!old.mode !== !!state.mode) layout()
  else sync()
}

function setup() {
  const display = screen.getPrimaryDisplay()
  state = initial(display.id)
  const webPreferences = {
    preload: join(__dirname, 'preload.cjs'),
    contextIsolation: true,
    sandbox: true,
    nodeIntegration: false,
    webSecurity: true,
  }
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, done) => done(false))
  panel = new BrowserWindow({
    title: 'PokéFocus',
    icon: join(home, 'art', 'icon.png'),
    width: 436,
    height: Math.min(708, display.workArea.height - 12),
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
  panel.on('closed', () => app.quit())
  panel.once('ready-to-show', () => panel.show())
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
  void overlay.loadFile(file, { hash: 'overlay' })
  void panel.loadFile(file)
}
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (!panel || panel.isDestroyed()) return
    if (panel.isMinimized()) panel.restore()
    panel.focus()
  })
  app.whenReady().then(setup)
}
