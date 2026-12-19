import { Sheet } from './JournalForms'
import type { WindowsInfo, Preference } from './windows'
import mark from '../packaging/mark.png'

const { send } = window.companion
export function WindowsSettings({ info }: { info: WindowsInfo }) {
  function toggle(key: Preference, title: string) {
    return (
      <label>
        <input
          type="checkbox"
          checked={info[key]}
          onChange={(e) => send({ type: 'windowPreference', key, enabled: e.target.checked })}
        />
        {title}
      </label>
    )
  }
  return (
    <div className="prefGroup windowsGroup">
      <h2>Windows</h2>
      {toggle('startup', 'Open at Windows sign-in')}
      {toggle('minimise', 'Minimise to the system tray')}
      {toggle('close', 'Close to the system tray')}
      <small>
        {info.close
          ? 'Closing keeps the timer running. Double-click the tray icon to return.'
          : 'Closing quits and saves your session for later.'}{' '}
        Sleep pauses study. Resume after waking.
      </small>
      {info.warning && <p role="alert">{info.warning}</p>}
      <div>
        <button onClick={() => send({ type: 'tray' })}>Tray menu</button>
        <button onClick={() => send({ type: 'quit' })}>Quit PokéFocus</button>
      </div>
    </div>
  )
}
export function About({ info, close }: { info: WindowsInfo; close: () => void }) {
  return (
    <Sheet title="About PokéFocus" close={close}>
      <div className="aboutBuild">
        <div className="identity">
          <img width="80" height="80" alt="" src={mark} />
          <div>
            <strong>PokéFocus</strong>
            <br />v{info.version}
          </div>
        </div>
        <p>
          Windows x64 · Portable beta
          <br />
          Electron {info.runtime} · Local saves
        </p>
        <div>
          <button data-first onClick={() => send({ type: 'folder', target: 'data' })}>
            App data
          </button>
          <button onClick={() => send({ type: 'folder', target: 'backups' })}>Backups</button>
        </div>
        <p>Your progress stays on this Windows account when you replace the app folder.</p>
        <h3>Credits</h3>
        <p>
          Built with Electron and React. Fonts by The Soft Type, Press Start 2P and Nunito project authors.
          Pixel art and sound render locally.
        </p>
        <p>
          Unofficial fan project. Pokémon characters and names belong to their respective owners.
          Unaffiliated with Nintendo, Game Freak and The Pokémon Company.
        </p>
        <button onClick={() => send({ type: 'folder', target: 'licences' })}>Credits and licences</button>
      </div>
    </Sheet>
  )
}
