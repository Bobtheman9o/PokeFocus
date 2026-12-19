import { app, dialog } from 'electron'
import { join, isAbsolute } from 'node:path'
import { launch } from './main'

try {
  const base = process.env.LOCALAPPDATA
  if (app.isPackaged && (!base || !isAbsolute(base))) throw Error('Missing local application data')
  launch(app.isPackaged ? join(base!, 'PokeFocus') : join(__dirname, '..', '.local', 'seven'))
} catch {
  dialog.showErrorBox(
    'PokéFocus',
    'Could not open your application folder. Check free space and access to Local AppData.',
  )
  app.quit()
}
