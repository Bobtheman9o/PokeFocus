import { read } from '../src/session'
import { frameKey, hitSprite } from '../src/companions'
import { actions } from '../src/clips'
import { geometry } from '../src/route'
import { BrowserWindow, ipcMain, screen, type WebPreferences } from 'electron'
import {
  silhouette,
  type Target,
  inside,
  interactive,
  menuItems,
  menuKey,
  place,
  type Box,
  type EventKind,
  type Point,
  type Quick,
} from '../src/touch'
import type { Snapshot, Command } from '../src/session'

const same = (a: Box, b: Box) => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height

// Only the clipped sprite receives input. Expire it if rendering stalls.
export class Contact {
  private pad?: BrowserWindow
  private menu?: BrowserWindow
  private key = ''
  private ready = false
  private failed = process.platform !== 'win32'
  private timer?: NodeJS.Timeout
  private epoch = 0
  private lease = 0
  private held = 0
  private fallback = false
  private last?: Box
  private mask = ''
  private shape: Box[] = []
  private view?: Snapshot
  constructor(
    private panel: BrowserWindow,
    private overlay: BrowserWindow,
    private file: string,
    private prefs: WebPreferences,
    private dispatch: (c: Command) => void,
    private cursor = () => screen.getCursorScreenPoint(),
  ) {
    ipcMain.on('contact', (e, epoch: number, r: Target | null) => {
      if (
        !this.timer ||
        overlay.isDestroyed() ||
        e.sender !== overlay.webContents ||
        e.senderFrame !== e.sender.mainFrame ||
        epoch !== this.epoch ||
        this.menu
      )
        return
      try {
        this.arm(r)
      } catch {
        this.disable()
      }
    })
    ipcMain.on('press', (e, kind: EventKind, x: number, y: number) => {
      if (
        !this.timer ||
        !this.pad ||
        this.pad.isDestroyed() ||
        e.sender !== this.pad.webContents ||
        e.senderFrame !== e.sender.mainFrame ||
        !this.last ||
        this.menu
      )
        return
      if (kind === 'down' || kind === 'menu') {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return
        if (this.fallback && kind === 'down') {
          this.fallback = false
          return
        }
        if (
          this.held ||
          !this.shape.some((r) => inside({ x, y }, r)) ||
          !this.view ||
          !interactive(this.view, Date.now())
        )
          return
        if (kind === 'menu') {
          this.popup()
          return
        }
        this.held = Date.now()
        this.signal('down', { x: this.last.x + x, y: this.last.y + y })
        return
      } else if ((kind === 'up' || kind === 'cancel') && this.held) {
        this.held = 0
        this.fallback = false
      } else return
      this.signal(kind)
    })
    ipcMain.on('quick', (e, action: Quick, confirmed: boolean) => {
      if (!this.menu || e.sender !== this.menu.webContents || e.senderFrame !== e.sender.mainFrame) return
      const v = this.view,
        now = Date.now()
      this.closeMenu()
      if (!v || this.key !== menuKey(v, now) || !menuItems(v, now).includes(action)) return
      if ((action === 'reset' || action === 'end') && confirmed !== true) return
      if (action === 'open' || action === 'garden') {
        if (action === 'garden') {
          if (v.lab) {
            this.dispatch({ type: 'lab', value: null })
            this.dispatch({ type: 'demo', action: 'open' })
          } else {
            if (v.journal) this.dispatch({ type: 'journal', demo: false, open: false })
            this.panel.webContents.send('visit')
          }
        }
        if (this.panel.isMinimized()) this.panel.restore()
        this.panel.show()
        this.panel.focus()
      } else if (action === 'reset' && v.runId)
        this.dispatch({ type: 'restart', run: v.runId, phase: read(v.session, now).phaseIndex })
      else if (action !== 'close') this.dispatch({ type: action })
    })
    overlay.on('hide', () => this.stop())
    overlay.on('closed', () => this.stop())
    overlay.webContents.on('did-start-loading', () => this.stop())
  }
  private make(hash: string, box: Box) {
    const input = hash === 'contact'
    const w = new BrowserWindow({
      ...box,
      show: false,
      frame: false,
      transparent: input,
      backgroundColor: input ? '#00000000' : '#fff4d6',
      focusable: !input,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      hasShadow: !input,
      thickFrame: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      alwaysOnTop: true,
      title: input ? 'PokéFocus paw' : 'PokéFocus quick controls',
      webPreferences: { ...this.prefs, backgroundThrottling: false },
    })
    if (input) {
      w.setIgnoreMouseEvents(true)
      // Windows can consume the initial press on a non-activating window.
      // This notification belongs only to our shaped HWND. The ordinary DOM
      // down, if delivered, takes over capture without counting a second tap.
      w.hookWindowMessage(0x21, (_, l) => {
        const msg = l.readUInt16LE(2),
          r = this.last
        if (!r || !this.view || this.held || this.menu || !interactive(this.view, Date.now())) return
        const p = this.cursor()
        if (!this.shape.some((b) => inside({ x: p.x - r.x, y: p.y - r.y }, b))) return
        if (msg === 0x204) {
          setImmediate(() => {
            if (this.last && !this.menu && this.timer) this.popup()
          })
          return
        }
        if (msg !== 0x201 && msg !== 0x203) return
        this.held = Date.now()
        this.fallback = true
        this.signal('down', p)
      })
    }
    w.removeMenu()
    w.on('page-title-updated', (e) => e.preventDefault())
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    w.webContents.on('will-navigate', (e) => e.preventDefault())
    w.webContents.on('will-attach-webview', (e) => e.preventDefault())
    w.webContents.on('render-process-gone', () => this.disable())
    w.on('unresponsive', () => this.disable())
    void w.loadFile(this.file, { hash }).catch(() => {
      if (!w.isDestroyed()) this.disable()
    })
    return w
  }
  private signal(kind: EventKind, p = this.cursor()) {
    if (this.overlay.isDestroyed()) return
    const area = this.overlay.getContentBounds()
    // Outside the work area the renderer only needs a leave signal.
    const point = inside(p, area) ? { x: p.x - area.x, y: p.y - area.y } : { x: -1, y: -1 }
    this.overlay.webContents.send('point', { kind, ...point, epoch: this.epoch })
  }
  private release() {
    if (this.held) this.signal('cancel')
    this.held = 0
    this.fallback = false
    this.last = undefined
    this.mask = ''
    this.shape = []
    if (this.pad && !this.pad.isDestroyed() && this.pad.isVisible()) {
      this.pad.setIgnoreMouseEvents(true)
      this.pad.hide()
    }
  }
  private arm(f: Target | null) {
    const w = this.pad,
      v = this.view
    if (!v || !this.ready || !w || w.isDestroyed()) return
    if (this.held && !inside(this.cursor(), this.overlay.getContentBounds())) return this.release()
    if (!f || !interactive(v, Date.now())) return this.release()
    const m = v.monitors.find((d) => d.id === v.session.monitor)
    const a = this.overlay.getContentBounds(),
      { x, y, dpi, scale, pose, tick, leftWall, accent } = f
    if (
      !m ||
      dpi !== m.dpi ||
      !actions.includes(pose) ||
      !Number.isFinite(tick) ||
      typeof leftWall !== 'boolean' ||
      ![x, y, scale, accent].every(Number.isInteger) ||
      accent < 0 ||
      accent > 8
    )
      return this.release()
    const g = geometry({ ...m, width: a.width, height: a.height }, v.session.size)
    if (scale !== g.scale || x < 0 || y < 0 || x > g.w || y > g.h) return this.release()
    this.lease = Date.now()
    const id = v.garden.returning ?? v.garden.partner
    const side = Math.max(64, Math.ceil((48 * scale) / dpi) + 5)
    const outer = place({ x: 4 * Math.floor(x / dpi / 4), y: 4 * Math.floor(y / dpi / 4) }, side, side, {
      ...a,
      x: 0,
      y: 0,
    })
    const b = { ...outer, x: outer.x + a.x, y: outer.y + a.y }
    const key = [
      frameKey(id, pose, tick, leftWall, accent),
      scale,
      dpi,
      x - Math.round(outer.x * dpi),
      y - Math.round(outer.y * dpi),
    ].join('/')
    if (this.last && same(this.last, b) && this.mask === key) return
    const shape =
      this.mask === key ? this.shape : silhouette(f, hitSprite(id, pose, tick, leftWall, accent), outer)
    if (!shape.length) return this.release()
    if (!this.held) w.setIgnoreMouseEvents(true)
    if (!this.last || !same(this.last, b)) w.setBounds(b)
    if (!same(w.getBounds(), b)) return this.release()
    // Electron resets to a full rectangle for [], so never submit an empty mask.
    if (this.mask !== key) w.setShape(shape)
    if (!w.isVisible()) {
      w.showInactive()
      w.setAlwaysOnTop(true, 'pop-up-menu')
    }
    if (!same(w.getBounds(), b) || w.isFocusable()) return this.disable()
    this.last = b
    this.mask = key
    this.shape = shape
    if (!this.held) w.setIgnoreMouseEvents(false)
  }
  private closeMenu() {
    const w = this.menu
    this.menu = undefined
    if (w && !w.isDestroyed()) w.destroy()
  }
  private popup() {
    const v = this.view!
    this.key = menuKey(v, Date.now())
    const pet = this.last!
    this.signal('menu')
    this.release()
    const p = this.cursor(),
      a = this.overlay.getContentBounds()
    const width = Math.min(232, a.width),
      height = Math.min(350, a.height)
    const box = place(
      {
        x: pet.x + pet.width + width + 10 > a.x + a.width ? pet.x - width - 8 : pet.x + pet.width + 8,
        y: p.y - 48,
      },
      width,
      height,
      a,
    )
    const w = (this.menu = this.make('quick', box))
    w.once('ready-to-show', () => {
      if (this.menu !== w || !this.view) return
      w.webContents.send('snapshot', this.view)
      w.setAlwaysOnTop(true, 'screen-saver')
      w.show()
      w.focus()
    })
    w.on('blur', () => {
      if (this.menu === w) this.closeMenu()
    })
    w.on('closed', () => {
      if (this.menu === w) this.menu = undefined
    })
  }
  private disable() {
    this.failed = true
    this.stop()
  }
  stop() {
    clearInterval(this.timer)
    this.timer = undefined
    this.epoch++
    this.release()
    this.closeMenu()
  }
  sync(v: Snapshot) {
    const previous = this.view
    this.view = v
    if (
      this.failed ||
      !this.overlay.isVisible() ||
      v.settings.touch.mode === 'Ghost' ||
      v.recovery ||
      v.collection.discovery ||
      v.garden.demo
    ) {
      this.stop()
      return
    }
    if (
      previous &&
      (previous.session.monitor !== v.session.monitor ||
        previous.session.size !== v.session.size ||
        previous.garden.partner !== v.garden.partner ||
        previous.session.mode !== v.session.mode ||
        previous.settings.touch.mode !== v.settings.touch.mode ||
        previous.session.since !== v.session.since ||
        previous.lab?.edge !== v.lab?.edge ||
        !interactive(v, Date.now()))
    )
      this.stop()
    if (this.timer) return
    try {
      if (!this.pad) {
        this.pad = this.make('contact', { x: 0, y: 0, width: 64, height: 64 })
        this.pad.once('ready-to-show', () => {
          this.ready = true
        })
        this.pad.once('closed', () => this.disable())
      }
      this.timer = setInterval(() => {
        try {
          const now = Date.now()
          if (!this.overlay.isVisible() || !this.view) return this.stop()
          if (!interactive(this.view, now) || (this.menu && this.key !== menuKey(this.view, now))) {
            this.closeMenu()
            this.release()
            return
          }
          if (this.menu) return
          if (
            this.last &&
            (now - this.lease > 145 || (this.held && now - this.held > (this.fallback ? 650 : 15000)))
          )
            this.release()
          this.signal('sample')
        } catch {
          this.disable()
        }
      }, 20)
    } catch {
      this.disable()
    }
  }
}
