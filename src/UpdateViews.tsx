import type { UpdateState } from './updates'
import type { WindowsInfo } from './windows'
import mark from '../packaging/mark.png'

const { send } = window.companion
const labels: Record<UpdateState['status'], string> = {
  idle: 'Ready to check',
  checking: 'Checking for updates…',
  current: 'You’re up to date.',
  available: 'Update available',
  empty: 'No published releases available for this channel.',
  offline: 'Unable to check for updates. Check your connection.',
  unavailable: 'Unable to check for updates. Releases may be private or unavailable.',
  limited: 'GitHub’s request limit was reached. Try again later.',
  timeout: 'GitHub took too long to respond. Try again later.',
  invalid: 'Unable to verify the release information.',
  missing: 'No Windows x64 download is available yet.',
}

export function UpdateCard({ u, settings = false }: { u: UpdateState; settings?: boolean }) {
  if (!u.latest || u.status !== 'available') return null
  const version = u.latest
  const act = (action: 'view' | 'skip' | 'later') => send({ type: 'updates', action, version })
  return (
    <aside className="updateCard" aria-label="Update available">
      <strong role="status">
        <img src={mark} width={26} height={26} alt="" />
        PokéFocus v{version} is available
      </strong>
      {u.notes.length > 0 && (
        <ul>
          {u.notes.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      )}
      <div className="updateButtons">
        <button onClick={() => act('view')}>View Update</button>
        {!settings && (
          <>
            <button onClick={() => act('later')}>Remind Me Later</button>
            <button onClick={() => act('skip')}>Skip This Version</button>
          </>
        )}
        {settings && u.skipped === version && <span>Skipped</span>}
      </div>
      {!settings && u.warning && <small role="alert">{u.warning}</small>}
    </aside>
  )
}

export function UpdateSettings({ info }: { info: WindowsInfo }) {
  const u = info.updates,
    busy = u.status === 'checking'
  return (
    <div className="prefGroup windowsGroup updateGroup">
      <h2>Updates</h2>
      <dl>
        <div>
          <dt>Installed</dt>
          <dd>v{info.version}</dd>
        </div>
        <div>
          <dt>
            Latest{' '}
            {u.checked && u.status !== 'available' && u.status !== 'current' && u.status !== 'empty'
              ? 'saved'
              : ''}
          </dt>
          <dd>{u.latest ? 'v' + u.latest : '—'}</dd>
        </div>
      </dl>
      <small>Last successful check · {u.checked ? new Date(u.checked).toLocaleString() : 'Never'}</small>
      <label>
        <input
          type="checkbox"
          checked={u.automatic}
          onChange={(e) => send({ type: 'updates', action: 'automatic', enabled: e.target.checked })}
        />
        Automatically check for updates
      </label>
      <label>
        <input
          type="checkbox"
          checked={u.beta}
          disabled={busy}
          onChange={(e) => send({ type: 'updates', action: 'beta', enabled: e.target.checked })}
        />
        Include beta releases
      </label>
      <small>Checks contact GitHub. You choose when to download and install a new version.</small>
      <div>
        <button
          aria-disabled={busy}
          onClick={() => {
            if (!busy) send({ type: 'updates', action: 'check' })
          }}
        >
          Check for Updates
        </button>
      </div>
      {u.status === 'available' ? (
        <UpdateCard u={u} settings />
      ) : (
        <p role="status" className={'updateStatus ' + u.status}>
          {labels[u.status]}
        </p>
      )}
      {u.warning && <small role="alert">{u.warning}</small>}
    </div>
  )
}
