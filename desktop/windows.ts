import {
  app,
  Menu,
  Tray,
  screen,
  shell,
  dialog,
  type BrowserWindow,
  type MenuItemConstructorOptions,
} from 'electron'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'
import type { Snapshot, Command } from '../src/session'
import { switches, type WindowsCommand, type WindowsInfo } from '../src/windows'
import { Updates } from './updates'
import { loadOptions, saveOptions, trayState, type Options } from './windowsState'

export function restore(panel: BrowserWindow) {
  if (panel.isMinimized()) panel.restore()
  panel.show()
  panel.focus()
}

export function desktopControls(
  panel: BrowserWindow,
  root: string,
  snapshot: () => Snapshot,
  dispatch: (c: Command) => void,
  position: () => Electron.Rectangle,
  sync: () => void,
) {
  let closing = false
  const updates = new Updates(
    root,
    app.getVersion(),
    () => {
      if (!closing && !panel.isDestroyed()) sync()
    },
    (url) => shell.openExternal(url),
  )
  panel.once('ready-to-show', () => {
    const timer = setTimeout(() => void updates.check(), 5000)
    app.once('before-quit', () => {
      closing = true
      clearTimeout(timer)
    })
  })
  let options = loadOptions(root),
    quitting = false
  let warning: string | undefined
  const login = (openAtLogin: boolean) =>
    app.setLoginItemSettings({ name: 'PokeFocus', openAtLogin, path: process.execPath })
  const save = (next: Options) => {
    saveOptions(root, next)
    options = next
  }
  try {
    if (options.startup && options.exe !== process.execPath) {
      login(true)
      save({ ...options, exe: process.execPath })
    }
  } catch {
    warning = 'Check Windows Startup apps and choose your preference again.'
  }
  const tray = new Tray(join(app.getAppPath(), 'packaging', 'tray.png'))
  tray.setToolTip('PokéFocus')
  const open = () => restore(panel)
  tray.on('double-click', open)
  function menu() {
    const v = snapshot(),
      state = trayState(v, Date.now())
    const change = (action: 'start' | 'pause' | 'toggle') => {
      const current = snapshot(),
        check = trayState(current, Date.now())
      if (
        v.runId !== current.runId ||
        state.phase !== check.phase ||
        !check[action] ||
        v.recovery !== current.recovery
      )
        return
      if (action === 'toggle') {
        if (state.visible === check.visible) dispatch({ type: 'visibility' })
      } else if (v.recovery) dispatch({ type: 'recover' })
      else dispatch({ type: action, run: v.runId, phase: state.phase })
    }
    const visit = (destination: 'settings' | 'garden') => {
      open()
      panel.webContents.send('visit', destination)
    }
    const items: MenuItemConstructorOptions[] = [
      { label: 'Open PokéFocus', click: open },
      { label: state.status.replaceAll('&', '&&'), enabled: false },
      { type: 'separator' },
      { label: state.label, enabled: state.start, click: () => change('start') },
      { label: 'Pause session', enabled: state.pause, click: () => change('pause') },
      {
        label: (state.visible ? 'Hide' : 'Show') + ' desktop companion',
        enabled: state.toggle,
        click: () => change('toggle'),
      },
      { type: 'separator' },
      { label: 'Open Garden', enabled: state.navigate, click: () => visit('garden') },
      { label: 'Settings', enabled: state.navigate, click: () => visit('settings') },
      { type: 'separator' },
      { label: 'Quit PokéFocus', click: () => app.quit() },
    ]
    return Menu.buildFromTemplate(items)
  }
  const showMenu = () => tray.popUpContextMenu(menu(), screen.getCursorScreenPoint())
  tray.on('right-click', showMenu)
  const hide = () => {
    panel.webContents.send('panel-minimized', true)
    panel.hide()
  }
  panel.on('minimize', () => {
    if (options.minimise) hide()
  })
  panel.on('close', (e) => {
    if (quitting) return
    e.preventDefault()
    if (options.close) hide()
    else app.quit()
  })
  panel.on('query-session-end', () => {
    quitting = true
  })
  panel.on('show', () => panel.webContents.send('panel-minimized', false))
  app.on('before-quit', () => {
    quitting = true
    if (!panel.isDestroyed()) {
      const { x, y } = position()
      try {
        save({ ...options, x, y })
      } catch {
        dialog.showErrorBox('PokéFocus', 'Could not save your window position.')
      }
    }
    tray.destroy()
  })
  function info(): WindowsInfo {
    const { startup, minimise, close } = options
    return {
      startup,
      minimise,
      close,
      updates: updates.state,
      version: app.getVersion(),
      runtime: process.versions.electron,
      warning,
    }
  }
  function handle(c: WindowsCommand) {
    if (c.type === 'updates') {
      void updates.handle(c)
      return
    }
    if (c.type === 'tray') showMenu()
    if (c.type === 'closePanel') {
      if (options.close) hide()
      else app.quit()
    }
    if (c.type === 'windowPreference' && switches.includes(c.key) && typeof c.enabled === 'boolean') {
      try {
        const next = { ...options, [c.key]: c.enabled, exe: process.execPath }
        if (c.key === 'startup') login(c.enabled)
        try {
          save(next)
        } catch (e) {
          if (c.key === 'startup') login(options.startup)
          throw e
        }
        warning = undefined
      } catch {
        warning = 'Could not save this preference. Check folder access and Windows Startup apps.'
      }
    }
    if (c.type === 'folder' && ['data', 'backups', 'licences'].includes(c.target)) {
      const dir =
        c.target === 'licences'
          ? join(process.resourcesPath, '..', 'LICENSES')
          : c.target === 'data'
            ? root
            : join(root, 'data', 'backups')
      const failed = () => dialog.showErrorBox('PokéFocus', 'This folder could not be opened.')
      try {
        if (c.target === 'backups') mkdirSync(dir, { recursive: true })
        void shell.openPath(dir).then((error) => {
          if (error) failed()
        }, failed)
      } catch {
        failed()
      }
    }
  }
  return { info, handle, x: options.x, y: options.y }
}
