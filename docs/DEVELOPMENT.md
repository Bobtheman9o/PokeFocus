# Developing PokéFocus on Windows

[Home](../README.md) · [Architecture](ARCHITECTURE.md) · [Contributing](../CONTRIBUTING.md) · [Engineering guide](../AGENTS.md)

## Portable Windows build

For hosted builds, tag validation and draft preparation, follow [the release process](release-process.md). Locally, `npm run verify:zip` repeats the archive checks against the existing folder. It uses the Windows system tar.exe and a disposable extraction under .local. The [update tests](../tests/updates.test.ts) inject a network function. Never ship a mock endpoint, credentials or fixtures.

With Windows x64, Node 22.23.1 and npm 10.9.8, run `npm ci` then `npm run dist:zip`. Close any running copy in the output directory first. This also creates the unpacked app. Use `npm run dist:win` if you only need the directory. Keep `release/` local. The [packaging report](milestone-6c1-report.md) describes the checks. The version comes from package.json. The icon generator runs during packaging.

For packaged tests, use a temporary Windows account or start the EXE with a private temporary LOCALAPPDATA and APPDATA **only in the test process environment**. Use a separate extraction for each update test and reuse the disposable profile. Do not enable startup while testing on someone’s account. Check the tray and quit fully before switching copies. Never copy a live save into the package.

## Working locally

Use Windows 11, Git for Windows and a recent Node.js 22.x with npm. Development has been tested with Node 22.23.1 and npm 10.9.8. The Electron 45 runtime has its own Node version. Both environments need the built-in `node:sqlite` module.

For the first checkout, use an account with access to the private repository. Use Git Credential Manager’s browser sign-in if prompted. Never put a token in a URL, config file or chat.

```powershell
git clone https://github.com/Bobtheman9o/PokeFocus.git
cd PokeFocus
npm ci
npm run build
npm test
```

The first dependency install and Electron runtime download require network access. The [launcher](../Start%20PokeFocus.cmd) can prepare missing dependencies and bundles. It reuses existing bundles when present. Run `npm run build` after pulling or editing source, and rerun `npm ci` when the lockfile changes. Close an idle instance before reinstalling dependencies or launching a new build. Keep active study sessions uninterrupted.

- `npm run build` runs strict TypeScript checks, Vite for `dist/`, and esbuild for `build/main.cjs` and `build/preload.cjs`.
- `npm start` and `npm run dev` build and launch the **development** profile. Opening a second instance focuses the existing panel.
- Double-click **Start PokeFocus.cmd** for ordinary use. Keep the launcher at the repository root.
- Use `npm.cmd` in place of `npm` if PowerShell blocks the script wrapper. No execution-policy change is needed.

## Testing

| Command | Scope | Desktop required |
| --- | --- | :---: |
| `npm run build` | Types and production bundles | No |
| `npm test` | Time, routes, pixels, routines, rewards, collection, environment, migrations and recovery | No |
| `npm run smoke` | Real Electron windows, single and multi-phase laps, delivery, feeding, growth, hatching and companion checks | Yes |
| `npm run environment-smoke` | Normal and compact layouts, preferences, demo isolation, photos, visibility, reduced motion and muted audio | Yes |
| `npm run statistics-smoke` | Five statistics views, keyboard navigation, export, practice isolation and small windows | Yes |
| `npm run planner-smoke` | Journal pages, narrow layouts, linked demo lap, title privacy, optional reflection and return to normal | Yes |
| `npm run interaction-smoke` | Disposable notes, native input bounds, all four edges, interrupted drag, quick menu, Ghost, focus and demo isolation | Yes |
| `npm run inspector-smoke` | Test mode frame stepping, zoom levels, overlays, comparison and a disposable panel capture | Yes |
| `npm run progression-smoke` | Trainer Card, private PNG, journal summary, trophies, demo controls, reward queue and narrow layouts | Yes |

The [Windows workflow](../.github/workflows/windows.yml) runs `npm ci`, `npm run build` and `npm test` on pushes and pull requests targeting `main`. Its GitHub token has read-only contents access. It does not launch the desktop app. Inspect the failed step in the **Actions** tab before retrying a failed run.

### Interactive Windows checks

Use `npm run reliability-smoke` for the one-minute recovery fixture and keyboard checks. With that bundle built, run `node_modules\.bin\electron.cmd build/reliability-smoke.cjs --force-device-scale-factor=2` and repeat with 1, 1.25 and 1.5. Run `npm run reliability-smoke -- --journey` separately for the fresh task, paired one-minute phases, reflection, History, feeding and incubation. If the daily quests pay no berry, the journey waits another three minutes for a study berry. Each test prints its disposable directory. Scale overrides simulate DPI in Electron.

Run `npm run statistics-smoke` with an interactive desktop. It captures its own window under `.local/stats-*.png`, checks dates, filters, charts, demo sizes, ordinary session refresh and the compact return. The test substitutes a disposable path and a cancellation for Save As. After building it, run `node_modules\.bin\electron.cmd build/statistics-smoke.cjs --manual` for direct keyboard checks. Select a bar, search history, use Tab and Enter, verify private fields default off, then open and cancel the native dialog. Commit only reviewed fictional screenshots.

The [analytics tests](../tests/statistics.test.ts) exercise real disposable saves and independent totals. The [benchmark](../tests/statistics-benchmark.test.ts) bundles the production worker, writes 10,000 synthetic sessions in a temporary SQLite transaction and times the cold read, repeat, final page and a filtered query. It checks totals and invalidation after a write. One Windows run measured 288, 6, 48 and 10 ms respectively. Timings depend on hardware and cache state. Test correctness without a machine-specific time limit.

Run `npm run planner-smoke` for a fresh isolated profile. Its Electron runner uses the app controls, a simulated hover pointer and screenshots from its own windows. After that build, `node_modules\.bin\electron.cmd build/planner-smoke.cjs --full` also waits for a one-minute ordinary linked timer to finish while minimised. Check that the ordinary duration returns and the reflection stays inside the panel. Use `--manual` instead for up to four minutes of direct keyboard and pointer checks in the fictional journal. Keep the scenarios separate from physical mixed-DPI testing.

The journal tests cover local dates in Europe/Berlin, missed callbacks, replayed phases, pause and recovery, historical context, mode isolation, v5 migration and restoring a disposable copy. The initial 5A check ran on a single 1920 × 1080 work area. Include only reviewed fictional screenshots from `.local/planner-*.png` in the repository.

Use a normal, unlocked Windows desktop. The smoke entry points create temporary profiles under `.local/`. The app in those profiles has its own database and windows. Run these checks sequentially, away from an active study session.

```powershell
npm run smoke
.\node_modules\.bin\electron.cmd build/smoke.cjs --hidden
.\node_modules\.bin\electron.cmd build/smoke.cjs --restart
npm run environment-smoke
npm run interaction-smoke
npm run inspector-smoke
```

The hidden and restart checks use a paused five-minute plan with two seconds left. The hidden check counts the completion notes while muted. The restart check begins another timer during the return. Report these as recovery fixtures. For manual click-through, run `.\node_modules\.bin\electron.cmd build/smoke.cjs --click-test` after the smoke build. Click through Pikachu onto the switch within 60 seconds.

For changes to the panel, check keyboard focus, Esc, the normal 436 × 758 and compact 436 × 548 layouts, the taller Test mode layout, minimising and quitting. Check pause, scrubbing and the transition between desktop and garden. Record which screens and scaling settings were physically tested. Simulated geometry does not establish physical display behaviour.

The interaction smoke injects sample positions into its own process. For a real pointer pass after that build, run `.\node_modules\.bin\electron.cmd build/interaction-smoke.cjs --manual`. Use the disposable notes window. Click a gap under the tail, drag a selection across the pet and type. Hover for the clock, then click through it. Double-click, drag, release, right-click, cancel a restart and check the notes keep focus during passive interaction. Close the notes with Alt+F4 while they are focused. The fixture also times out automatically. Check mixed-DPI hardware and display unplugging separately.

### Preview art

Run `npm run smoke -- --starter` for a short desktop pass through the starter picker, a 30-minute incubation and the compact Pokédex layout. It stops before the timed laps. The full `npm run smoke` includes this check.

Use `npm run trainer-sheet -- --gif` to rebuild the [trainer gallery](../art/trainers/README.md) from production poses. Review standing, idle and celebration frames at native scale and enlarged. The normal launcher uses `.local/seven/` for this milestone. Keep the earlier profile separate.

Run `npm run progression-smoke -- --gif` for the fictional trainer screenshots and numbered level-up frames under `.local/`. Inspect the frames, PNG export and compact layouts before publishing. Exercise [the progression tests](../tests/progression.test.ts) on disposable databases. Preserve a v7 migration backup separately when upgrading a profile.

Use `npm run anatomy` for the [character review gallery](../art/review/README.md). Add `-- --gif` with FFmpeg on PATH to render both speeds. For a quick local check, `npm run anatomy -- --quick 0 1 2 3 4 5 6` writes travel and pose sheets under `.local/`. Supply only the roster indices you want. Keep the seven original species blocks in `art/review/baseline.png` fixed. The inspector and comparison sheets use the same atlas.

Check the poses at 1× through 4× on cream and navy. Follow the planted foot across each stride, check the change of support at each corner and compare the handle to both paws. In [Inspect](USER_GUIDE.md#inspect-an-animation-without-recording-your-desktop), check the hit mask and edge contacts independently. Record feedback by companion, animation and frame.

After the interaction smoke build, run `.\node_modules\.bin\electron.cmd build/interaction-smoke.cjs --gif` with FFmpeg on PATH to render [the interaction loop](../art/interactions.gif). It captures only the disposable overlay. Keep your real study window separate.

```powershell
npm run sheet
npm run garden-sheet
npm run collection-sheet
npm run roster-sheet
npm run environment-sheet
```

These commands regenerate tracked artwork. Review the diff before staging. Append `-- --gif` to any of the four hyphenated sheet commands to regenerate its animation with FFmpeg on PATH. The app itself needs no FFmpeg. See [asset provenance and outputs](ASSETS.md).

## Stable branch and checkpoints

Use **main** for verified work. Begin every session with the following inspection.

```powershell
git status -sb
git remote -v
git branch -vv
git fetch origin --tags
git log -5 --oneline --decorate
```

Check that `origin` is the owner’s private **Bobtheman9o/PokeFocus** repository. Do not copy credential-bearing output into issues or chat. Preserve uncommitted changes and inspect divergence before switching or pulling. On a clean, tracking `main`, `git pull --ff-only` takes a straightforward update. If Git reports divergence, compare `git log --left-right --oneline main...origin/main` before integrating the histories.

For a major change, first verify that the previous working build has a recoverable tag or create a clearly named checkpoint. A tag covers committed files only. Preserve pending work separately. For any storage change, also keep a verified pre-upgrade SQLite backup outside Git. Run migration experiments on disposable copies in separate folders.

Use a branch such as `codex/season-preview` for larger experiments. Push the branch with `git push -u origin HEAD` and open a pull request against `main`. Review CI and merge through the normal workflow. Use plain `git push` and `git pull` on a branch once its upstream is configured.

## Completing a milestone

1. Update the [changelog](../CHANGELOG.md), [roadmap](../ROADMAP.md) and guides. Check relative links and review preview images for personal information.
2. Run the build, automated tests and relevant interactive checks. Review `git status --short`, stage explicit paths and inspect `git diff --cached --stat`, `git diff --cached` and `git diff --cached --check`. Check the outgoing history for sensitive data. Ignore rules alone cannot remove committed files.
3. Commit verified work with a meaningful subject. Push to the verified private origin without force. After any pull request merge, update local `main` to the verified merged commit.
4. Check the Windows workflow for that exact SHA. Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/main`. Tag a completed major milestone at its verified commit using the existing lowercase convention, then push that specific new tag. Never replace a published tag.
5. Check `git status -sb`, the upstream and the remote tag target. Report the hash, test results and any outstanding checks. If connectivity or permissions block publication, preserve the local commit and explain which step remains.

## Save safety

Use [the recovery guide](USER_GUIDE.md#find-your-saves-or-restore-a-backup) before restoring a database. Keep tests under `.local/` and never use the live study file for tests. The schema history and invariants are in [ARCHITECTURE.md](ARCHITECTURE.md). A historical checkout needs its own compatible data folder. Git ignores local application data and cannot recover it.
