# Milestone 6C.1 · PokéFocus portable Windows beta

**0.9.0-beta.1 is ready for private Windows testing. Public release remains on hold.** The [6A review](https://github.com/Bobtheman9o/PokeFocus/pull/8) and [6B.1 fixes](https://github.com/Bobtheman9o/PokeFocus/pull/9) were merged into private main before packaging. The beta is based on `0cf47cc`. No release was published.

Right-click **PokeFocus-v0.9.0-beta.1-Windows-x64.zip**, choose **Extract All**, open **PokeFocus** and double-click **PokeFocus.exe**. Keep the whole folder together. There is no installation step. See the [plain-language readme](../packaging/README.txt) for updates, recovery and removal.

![Packaged timer on first launch](6c1/launch.jpg)
![Native tray menu during study](6c1/tray-running.jpg)

## What was measured

| Item | Result on the Windows 11 test PC |
| --- | --- |
| ZIP | 149,191,592 bytes (149.19 MB) |
| Extracted folder | 325,625,904 bytes (325.63 MB), 28 files |
| Launch | About 2.9–3.0 seconds across two launches, from starting the process to a populated main window title. Rendering may take longer. |
| Idle with Garden visible | About 1.03% of total CPU over 12 seconds on 12 logical processors. Five processes totalled 209.28 MiB private bytes and 445.18 MiB working set. The latter can count shared pages more than once. |
| Identity | PokéFocus, PokeFocus.exe, file and product version 0.9.0-beta.1. No company or digital signature. |

SHA-256 of the ZIP

```text
05128205f722690ef9d3cd6846fdaa67b88dc0ee422f0f5d33a3f647c0849558
```

These observations are from one development PC. They do not predict performance on other systems. Optimisation was deferred.

## Rebuild on Windows x64

Tested on Windows 11 Home build 26300 with Node 22.23.1, npm 10.9.8 and Electron 45.7.0. Developers need network access for the initial dependencies and runtime. End users need only the extracted folder.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked dependencies in a clean checkout. |
| `npm run dev` | Build and open the development launcher profile. |
| `npm run build` | Type-check and build the local renderer and desktop bundles. |
| `npm run test` | Run the automated suite. |
| `npm run dist:win` | Build the Windows x64 folder in `release/win-unpacked`. |
| `npm run dist:zip` | Build the folder and write the ZIP and its `.zip.sha256` file in `release`. |

After installing dependencies, **npm run dist:zip** is the only packaging command needed. Close any running copy in the output directory first. A separate export of the staged source files followed by `npm ci`, packaging and tests produced the same SHA-256 on this PC. Generated release files stay out of Git.

The [packager](../tools/package-win.mjs) stages the portable Vite renderer, minified esbuild desktop entry points, local assets and minimal metadata. [electron-builder](https://www.electron.build/configuration.html) 26.18.0 creates an x64 directory. The script applies native Windows resources with resedit and writes a sorted, fixed-timestamp ZIP with yazl. [package.json](../package.json) supplies the version for the package, Windows metadata, About, filename and bundled readme.

```text
PokeFocus/
  PokeFocus.exe
  README.txt
  LICENSE.electron.txt
  LICENSES.chromium.html
  LICENSES/                     Credits, React, React DOM, Scheduler and font notices
  locales/                      English locale data
  resources/
    app.asar                    Bundled application
    app.asar.unpacked/build/
      statWorker.cjs            Read-only statistics worker
  *.dll, *.pak and other Electron runtime files
```

Early build inspection found unnecessary dependencies, the Electron sample app and a viewer image. The final package checks the 15 application files against the staging list and excludes development profiles, fixtures, maps, audit material and shell launchers. The statistics worker has a real path outside the archive. The packaged History and Overview views both returned the saved work.

The renderer keeps its sandbox, context isolation, disabled Node integration, restricted navigation, content security policy and validated IPC. Folder commands choose from fixed destinations. [Electron fuses](https://www.electronjs.org/docs/latest/tutorial/fuses) disable RunAsNode, Node options and CLI inspection, require the app archive and enable embedded ASAR integrity checks. These checks do not authenticate the publisher or protect every external runtime file.

## Identity and Windows controls

![Original clock, open book and leaves](../packaging/mark.png)

The [icon generator](../tools/icon.mjs) supplies the [ICO](../packaging/PokeFocus.ico) at 16, 24, 32, 48, 64, 128 and 256 pixels with a simplified small glyph. The executable carries the icon for Windows and user-made shortcuts. The panel and tray use the same design. No shortcut is installed. [Settings](6c1/settings.jpg) and [About](6c1/about.jpg) show the options, version, credits and folder controls.

- **Open at Windows sign-in**, **Minimise to the system tray** and **Close to the system tray** all default off. After a move, launch the new copy once to refresh an opted-in startup path. Turn off startup before deleting the app.
- X normally saves and quits. With close to tray enabled, X hides the panel and study continues. **Quit PokéFocus** exits in either mode. A second launch restores the existing panel. The tray double-click handler uses the same restore function.
- The [native tray menu](../desktop/windows.ts) gets its status, phase and remaining time when opened. Reopen to refresh. Playback checks the session and phase again before acting. Compare [idle](6c1/tray-idle.jpg), [running](6c1/tray-running.jpg) and [paused](6c1/tray.jpg). The screenshots show the actual Electron Tray popup invoked through **Settings → Tray menu**, the same function bound to right-click. The physical tray icon could not be targeted directly during this test.
- The window position is checked against the available work area. A Windows suspend event pauses study and resume updates the windows. The user can then press Resume. Hardware checks remain below.

## Progress and updates

The packaged profile is **%LOCALAPPDATA%\PokeFocus** on the current Windows account. Choose **Settings → About PokéFocus → App data** or **Backups**. Replacing the extracted folder leaves that profile in place. The development launcher still uses `.local/seven`. There is no automatic import from development. All packaged testing used temporary app-data paths limited to the test process and its children.

- `data\study.sqlite` retains schema v8. Transactions, foreign keys, full synchronisation, session checkpoints and unique reward records remain in effect. Active sessions reopen paused. Windows preferences and panel position use a separate flushed temporary file and rename to `windows.json`.
- Startup rejects an empty, damaged or newer database. The app preserves the original for manual recovery. A verified pre-migration copy is kept separately from the three newest regular backups in `data\backups`. The [recovery instructions](../packaging/README.txt) describe restoring a copy to a fresh data folder with the app closed.
- To update, quit fully and extract into a new location. Launch the new executable under the same account and check progress. Keep a backup before upgrading. Moving this version was tested. Future schema changes still require their own migration and rollback checks.

## Packaged Windows walkthrough

The EXE was run directly from fresh ZIP extractions outside the project under temporary folders including **Study 一**, **Updated café 二** and **Final extract 雪**. No npm, development server, runtime installer, terminal window or elevation prompt was needed on this PC. The following captures use fictional data. The first run used an earlier packaged candidate. Recovery, native tray controls, statistics and persistence were checked again with the final ZIP.

1. Created and pinned **Botany · Sketch two leaves**, saved **Garden sprint** with two one-minute Focus phases and chose Pikachu. See [routine](6c1/routine.jpg) and [study](6c1/study.jpg). Short phases ran in real time.
2. Inspected the separate desktop overlay at the [bottom](6c1/run.jpg), [right wall](6c1/climb.jpg), [ceiling](6c1/ceiling.jpg) and [left wall](6c1/descent.jpg). The companion climbed, moved left overhead and descended. Checked the hover bubble, greeting and [right-click controls](6c1/quick.jpg).
3. Paused and resumed, minimised to tray, closed to tray and launched again. The same main process returned with the countdown advancing. See the [restored panel](6c1/restored.jpg).
4. Completed both phases, received [rewards](6c1/rewards.jpg), chose **Finished the task**, checked [statistics](6c1/statistics.jpg) and [fed Snorlax](6c1/feeding.jpg). A separate extraction [reopened](6c1/reopened.jpg) with the saved routine and 42 XP.
5. Quit during another sprint. After midnight the final build offered [paused recovery](6c1/recovery.jpg) with 01:51 left. Resumed, used the native menu to pause and resume, tried the sound preview and returned audio to off. Checked [completion](6c1/completed.jpg), [overview](6c1/two-days.jpg), [history](6c1/history.jpg) and the [garden](6c1/garden.jpg).
6. Started a Bulbasaur egg, quit via the tray and checked [incubation after another move](6c1/egg.jpg). The disposable database passed its integrity check with two completed sessions, 240,000 productive milliseconds, level 3, 64 XP, three available berries, one eaten and three regular backups. No credit accrued while closed. Individual day labels truncate partial minutes, so their displayed values can sum to less than the overall four minutes.
7. With close to tray off again, X exited fully. Both exit paths left no PokéFocus processes. No personal study data was used.

## Verification and release blockers

- The build and all 142 automated tests passed, including [Windows preferences, tray state, icon sizes, rejection of damaged saves and recovery from backup](../tests/windows.test.ts). All eight Windows development runs passed separately from the EXE walkthrough. These covered statistics and privacy, environment and audio, desktop interaction, the full one-minute planner check, reliability, hidden delivery, immediate restart and the complete overlay and garden sequence. The hidden and restart cases used a paused plan close to its end.
- Microsoft Defender custom scans of the ZIP and unpacked directory reported no threats. Security settings were unchanged. The production dependency audit reported zero findings. The full npm audit reported 11 moderate findings in the development toolchain, including glob and minimatch, with no high or critical findings. Review tool updates before distribution. The production dependency audit alone does not assess the embedded browser runtime.
- The build warns about the missing author. Publisher and company fields were deliberately left blank. The EXE is unsigned. No SmartScreen prompt appeared for the locally built file. Downloaded copies may trigger Windows or antivirus warnings. A checksum alone cannot establish trust.
- No network requirement was observed and a connection sample found no established TCP connections for the app. A fully disconnected test, clean Windows 10 and 11 x64 machines and a standard account without developer tools remain unverified.
- Still check the notification area icon by physical right-click and double-click, taskbar pinning and shortcut appearance, Windows sign-in after moving the folder, physical sleep and wake, mixed-DPI monitor disconnection and audible output through speakers. Sign-in registration was left off on the test PC.
- Before a public release, resolve the [artwork and branding permissions](ASSETS.md), project licensing, publisher and signing decisions. No public release automation or distribution work was started.
