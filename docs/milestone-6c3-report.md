# PokéFocus 6C.3 · Windows release candidate review

**20 December 2026 · v0.9.0-beta.1 · NOT READY for public distribution.** Ready for owner review as a private portable build. No reproducible P0 or P1 application defect remains in the exercised paths. Public use of the character and reference artwork remains unresolved, the archive carries private testing instructions, the public security contact is undecided and Windows 10 has no physical result. A local ZIP cannot establish what an Internet download will look like to SmartScreen.

## Scope and build identity

The baseline was clean private main at `8574de2f006351a00f15dc84b48e0cdf145dc6a5`. It includes the promotional video and the merged [trainer and collection update](https://github.com/Bobtheman9o/PokeFocus/pull/7), [audit](https://github.com/Bobtheman9o/PokeFocus/pull/8), [reliability fixes](https://github.com/Bobtheman9o/PokeFocus/pull/9), [portable packaging](https://github.com/Bobtheman9o/PokeFocus/pull/10) and [update checker and release automation](https://github.com/Bobtheman9o/PokeFocus/pull/11). No open issues or pull requests surfaced before this review. The [roadmap](../ROADMAP.md) still defers performance work across machines and deeper sprite revisions.

The new branch is `codex/milestone-6c3-final-qa`. The tested executable comes from **`caa64a69af32e2138b158da303a5d497e1ed80cb`**. Changes after this build are limited to documentation, evidence and issue intake. No schema, reward rule, character, release tag or visibility change. The precise build matters because these private iterations share the same unpublished version.

| Evidence | Meaning |
|---|---|
| A | Original production ZIP rebuilt from main. SHA-256 `45158f982d35c4225e6af0b7ecdd18e9e92b0b037e49a9751bf58bd2e81389b3`, matching the previous private build. |
| B | Packaged fixes at `b2ae05e`. Superseded after finding adjacent review notes at 200%. |
| C | Final portable ZIP after the CSS correction and added regression assertion. |
| E | Electron integration tests using the production modules and disposable test entries. Includes development-only demos. |
| T | Automated logic, SQLite, rendering or workflow checks. These supplement packaged checks. |

All app tests used temporary or project-local QA profiles. The packaged copies were extracted outside the checkout into distinct Windows folders with spaces and a Unicode character. App data and roaming paths were scoped to child processes. No personal study profile, clock, timezone, network settings or startup registry entry was changed.

## Final artifact

| Property | Verified result |
|---|---|
| Local file | `release/PokeFocus-v0.9.0-beta.1-Windows-x64.zip` beside `SHA256SUMS.txt` |
| SHA-256 | `616e9ba658b874b36effc7f3dd7fb5ee7063a0a5e45b33469b40583f837893bc` |
| Size | 149,204,548 bytes compressed, 325,666,474 bytes extracted across 29 files |
| Executable | `PokeFocus/PokeFocus.exe`, product PokéFocus, product and file version 0.9.0-beta.1, x64, Authenticode status NotSigned |
| Verification | `npm run dist:zip`, independent extraction, packaged launch without Node or a server command, 15 application files, native icon and tray graphic, bundled fonts and notices. Microsoft Defender returned no detections on this ZIP and extracted tree. The scan reflects this machine and signature set. |

## First visit

The [original first launch](6c3/first.jpg) made the first action clear. The large 25-minute clock and green Start control work without setup. Settings is at the top. The pet starts automatically despite the idle switch being off. The hint now covers right-click, linking a task, ordinary berries and quest extras. The Garden shows why an egg must wait. A new user can type a task directly in Study, although the six tabs and changes in window size still take attention. Progression is easiest to understand after seeing a session receipt. This is one expert walkthrough, with no student usability panel.

| C · New profile | A · The four-phase preset | B · Locked egg explained |
|---|---|---|
| ![First launch](6c3/rc-first.jpg) | ![Default routine](6c3/starter.jpg) | ![Garden during study](6c3/egg-fixed.jpg) |

## Defects and disposition

| ID | Severity | Observation and action | Result |
|---|---|---|---|
| 01 | P1 | A valid SQLite file with an unrelated table and version zero was silently populated with the app schema, reaching 36 tables. Refuse existing unversioned files before migration. No original row loss observed. | Fixed. The regression checks byte equality. |
| 02 | P2 | Double-clicking the centre of Start at 200% put Restart under the second click. The confirmation prevented loss. Guard repeated pointer input near the original point for 450 ms. Keyboard activation stays available. | Fixed at 100% and 200%. [Before](6c3/double-before.jpg) · [After](6c3/rc-double.jpg) |
| 03 | P2 | The first quick menu wrapped during font loading and moved its buttons. Keep the title and next phase on one line with full text on hover. | Fixed. [Before](6c3/quick.jpg) · [After](6c3/quick-final.jpg). An exceptionally long title will truncate. |
| 04 | P2 | The [egg picker](6c3/egg-locked.jpg) accepted a choice during a run with no path to incubate. Lock both controls and give the reason during study and animation. | Fixed. [Paused state](6c3/egg-fixed.jpg) |
| 05 | P2 | A [one-minute session](6c3/outcome150.jpg) could show 67 seconds without explaining the earlier attempt. Read the stored restart counter and explain the credit. | Fixed without changing the amount. |
| 06 | P3 | First-use copy did not account for bonus berries on very short sessions. | Fixed by naming quests in the existing hint. |
| 07 | P3 | In B, two summary notes touched when there was no bonus line. | Fixed in C. [200% verification](6c3/rc-restart.jpg) and text separation assertion. |

The scorecard and checklist below distinguish product defects from gaps in hardware and distribution evidence.

## Save compatibility

A fictional profile generated with the study engine contained four sessions (30, 60, 60 and 15 minutes), a four-minute custom routine, two Unicode tasks, Rowan, badges, partners, winter snow, 3× size and a Snivy egg. A ran against this profile. In that package I fed one berry, pinned a task, completed the other and quit. I kept a closed copy, fingerprinted every table and moved to separate extracted packages B and C on the same simulated Windows account.

All 35 table contents matched before and after C, including after exit. SQLite quick check returned OK. Startup, minimise, close and window coordinates retained their values. The journal showed 2h 45m, matching 165 productive minutes. The Garden retained 32 berries, six eaten and 15 of 180 incubation minutes. The four one-minute phases stayed selectable. This was an in-place **v8 to v8** compatibility check using different program folders and the same unpublished version. Older schema upgrades were exercised separately in tests.

| A · After feeding | C · After replacement | C · Unknown database |
|---|---|---|
| ![Pre-update garden](6c3/before-update.jpg) | ![Updated garden](6c3/rc-update.jpg) | ![Save protection warning](6c3/rc-save.jpg) |

The unrelated file's SHA-256 stayed identical after the packaged warning and exit. Other tests covered corrupt bytes, an empty file, a newer schema and opening a verified backup in a separate folder. No production save was used.

## Resource use and stability

Windows 11 Home build 26300, Ryzen 5 5600X (6 cores, 12 logical processors), RTX 4070 SUPER, one 1920 × 1080 display at 100%. Node 22.23.1, npm 10.9.8 and Electron 45.7.0. PowerShell sampled only the matching packaged executable path. CPU is the sum of process CPU seconds divided by elapsed time and 12. Memory is the sum across the process tree in MiB. Shared working pages may be counted more than once. Samples include other desktop activity, testing and capture overhead.

| Window state | Samples | Mean host CPU | Mean private | Mean working set |
|---|---:|---:|---:|---:|
| A · idle | 6 × 2 s | 0.68% | 214.6 | 443.1 |
| A · visible, active | 12 × 5 s | 2.64% | 282.4 | 582.8 |
| A · tray, companion hidden before reboot | 157 × 5 s | 0.45% | 285.4 | 598.5 |
| A · tray, hidden after recovery | 45 × 5 s | 0.41% | 260.6 | 562.7 |
| C · idle | 6 × 2 s | 1.23% | 206.1 | 440.9 |
| C · visible, active | 8 × 2 s | 2.21% | 271.6 | 571.1 |

Time to first main-window title, polled at 50 ms, was 2.89 seconds for A and 3.02 seconds for C on first launch in fresh folders. A warm C reopen with saved state took 0.62 seconds. These are first-launch proxies with normal OS caching. Time to an interactive paint on a clean machine is unknown.

The 20-session Electron stress test (`npm run reliability-smoke -- --cycles`) drove Start, Pause, Resume, End, confirmation and dismissal. It left 20 distinct ended records and zero harvests. At cycles 1/5/10/15/20 the final run reported private memory of 262/301/294/289/296 MiB and working sets of 564/581/581/580/583 MiB. Three windows and six processes persisted throughout. The earlier run peaked at 335 MiB private before dropping to 327 MiB. Some growth from startup is clear. Neither run establishes a leak or long-term stability. No duplicate command effects or duplicate rewards appeared. Event listeners and intervals were not individually counted.

For 120 overlay animation callback intervals on C's Electron test entry the median was 6.9 ms, p95 7.0 ms and maximum 7.1 ms. An earlier run during other desktop work had one 55.5 ms interval. Callback cadence does not measure displayed frames or guarantee smoothness on slower PCs. Repeated packaged quits released the matching executable. The timer survived a real OS restart via recovery, so continuous overnight stability remains unverified.

## Screenshots and user paths

| C · Journal session | C · Separate quest bonus | C · All companions |
|---|---|---|
| ![Fictional linked task](6c3/rc-linked.jpg) | ![Reward and review](6c3/rc-reward.jpg) | ![Collection](6c3/rc-dex.jpg) |

| C · First hatch | C · Growth | C · Final size |
|---|---|---|
| ![Discovery](6c3/rc-hatch.jpg) | ![Five berries eaten](6c3/rc-growth.jpg) | ![Size five](6c3/rc-grown.jpg) |

[Trainer style and progress](6c3/rc-trainer.jpg) · [First badge](6c3/rc-award.jpg) · [Study chart](6c3/statistics.jpg) · [Tray](6c3/tray.jpg) · [Update status](6c3/updates-final.jpg) · [Ghost mode](6c3/ghost.jpg)

## Checklist

One result per numbered group. Pass applies only to the scope in the evidence column. Unverified means a real-world path remains open even when the underlying logic passed. Distribution failures are included. Retests supersede fixed defects. Automated cases and integration runs are reported separately to avoid counting the same work twice.

| # | Check | Result | Evidence |
|---:|---|---|---|
| 01 | Current approved baseline | Pass | A · Clean checkout, origin and merge history checked. |
| 02 | Production ZIP and first run | Pass | A, C · New profiles, no development server, timer immediately usable. |
| 03 | Version, executable, icon and assets | Pass | C, T · Metadata, seven native sizes, tray graphic, local fonts, extracted file inventory, checksums. |
| 04 | Single timers and limits | Pass | A, C, T · 1, 25 and 180 minute values. One-minute real completion. |
| 05 | Custom routines and phase editing | Pass | A, B, E · Duplicate, name, add, remove and edit. Blank name blocked. 181 minutes rejected, 180 accepted. [Editor](6c3/editor200.jpg). |
| 06 | Short and long plans | Pass | A, B, T · Saved 205-minute plan and [four-minute plan](6c3/short.jpg). No 205-minute wait. |
| 07 | Real 3/17/5/5 session | Pass | A · All four planned durations and phase receipts matched. Includes one reboot and explicit resume. |
| 08 | Countdown and phase changes | Pass | A, E, T · Review followed Focus, then Break. Four ten-second laps, late callback and phase boundaries checked. |
| 09 | Pause, resume, rapid Start and Pause | Pass | B, C, E · One intended transition, no unexpected confirmation. |
| 10 | Restart and reset | Pass | A, C, E · Confirmed restart pauses at zero. Effort kept, practice reset checked separately. |
| 11 | End early, cancel and finish | Pass | C, E · Confirmation, Escape, Keep studying, ended record, no harvest, review and ordinary completion. |
| 12 | Close, quit, reopen and discard | Pass | A, C, T · X on C saved 26,713 ms. Reopened at 24:34. Separate discard and recovery logic tests. |
| 13 | Forced exit and recovery | Pass | A · Terminated only a separate test process. [Crash recovery](6c3/crash.jpg) used 7,845 ms banked. [Normal recovery](6c3/recovery150.jpg) retained 25,616 ms. |
| 14 | Duplicate and repeated launches | Pass | A, B · Four additional starts exited. One timer and one active record. A second launch restored the hidden app. |
| 15 | All seven companions | Pass | A, C, E, T · All seven entries inspected. Pikachu real routine, Mew linked minute, Squirtle, Bulbasaur, Charmander, Snivy and Popplio each finished from eight seconds remaining in prepared saves. |
| 16 | Running, climbing, ceiling, descent and turns | Pass | A, C, E, T · Visible movement, Mew on the upper route, four-edge alpha samples, inspector and per-species drawing tests. Full per-species physical laps remain unverified below. |
| 17 | Hover, clicks, animation and menu | Pass | A, B, E · Countdown, next phase, double-click reaction and right-click Visit garden. |
| 18 | Dragging and interrupted drag logic | Pass | E, T · Route clock, threshold, interruption, return, seven partners. |
| 19 | Pet size, display and fallback logic | Pass | A, B, C, T · 1× to 4×, one monitor listed, simulated changed displays and fallback. |
| 20 | Transparency, focus and Ghost | Pass | B, E, T · Transparent bounds, passive overlay, focusable requested menu, Ghost removed the input window, alpha mask excludes effects. |
| 21 | Mid-session settings and partner | Pass | A, B, C · Size and tray settings live. Queued Popplio during Mew's minute. Mew stayed on its saved run. |
| 22 | Berry accumulation and feeding | Pass | A, C, T · Ordinary and quest credits, single and five-berry meals, [replay](6c3/rc-delivery.jpg) and stale revision rejection. |
| 23 | Snorlax growth | Pass | C, E, T · Inspected sizes 1–5. Watched 1→2. Other stages used earned fixture totals of 30, 120 and 360. |
| 24 | Environment, interactions and décor | Pass | B, C, E, T · Winter snow, sunset, live Garden, meal lock, weather cycle, local clock, particles, reduced motion and unlocks. |
| 25 | Eggs, hatching and collection | Pass | B, C, E, T · Confirmed incubation in journey, partial progress after update, [ready egg](6c3/rc-egg.jpg), actual hatch, equip and collection. All starter choices in tests. |
| 26 | Task creation, editing and deletion | Pass | C · Empty Enter added nothing. Multilingual title with emoji added, edited and deleted by confirmation. |
| 27 | Long inputs | Pass | A, C, E · Unicode routine and task. Separate 180-character unbroken-title check in compact layout. |
| 28 | Pinning and completion | Pass | A, B, C · Pin, complete, restore and reflect. |
| 29 | Filters and journal navigation | Pass | B, E · Filter by priority and maximum duration, clear filters and move between Today, subjects and statistics. |
| 30 | Goals, agenda and calendar | Pass | B, C · Month and agenda showed dated tasks. Changing Sunday to 181 minutes changed the visible weekly total to 961 and Today to 3h 1m. |
| 31 | Task-linked session and reflection | Pass | C, E · Real 60,000 ms completed run. Saved Finished the task. Repeated with a restarted two-phase plan in Electron. |
| 32 | Trainer choice, XP and levels | Pass | A, C, E · Four choices visible, Mystic selected, level 4 after the routine and level 24 on a seeded profile. |
| 33 | Quests, challenges and trophies | Pass | A, C, E, T · Daily and weekly rewards, 28/64 grid, earned and locked cases, badge and quest rules. |
| 34 | Simultaneous notifications and duplicate prevention | Pass | A, C, E, T · Seven rewards expanded without covering controls. Reopen, stale acknowledgements and repeated checkpoints paid once. |
| 35 | Daily, weekly and lifetime totals | Pass | B, C, E, T · 165-minute chart and four receipts, Today and week goals, seeded 32h 45m card, statistics calculations. |
| 36 | Charts, filters, history and interrupted sessions | Pass | B, C, E, T · Bar to four history rows, individual phase details, ended work, date ranges and empty states. |
| 37 | Date and timezone arithmetic | Pass | T · Local midnight, month change, both Berlin DST changes, saved offsets, clock rollback and quest deduplication in isolated tests. |
| 38 | Audio settings | Pass | B, E, T · Audio on/off, Music, SFX and chime changed independently, preview, play minimised, soundscape selection logic and audio graph sample. No speaker quality judgement. |
| 39 | Motion, privacy and interaction preferences | Pass | B, E, T · Tested private titles, reduced motion, Full, Study, Ghost, hover timing and preference validation. |
| 40 | Tray, startup defaults and persistence | Pass | A, B, C, T · Menu, hide, minimise, close to tray, restore and Quit, options initially off, settings survive reopening. |
| 41 | Update checker and simulated outages | Pass | B, T · Manual private response, opt-in and channel rules, offline, timeout, malformed, missing asset, duplicate request and rate-limit tests. |
| 42 | Display geometry and scrolling | Pass | A, B, C, E, T · Physical 1080p. Forced DPI and route matrix detailed below. Top and bottom reached by keyboard. |
| 43 | Data move, replacement and recovery | Pass | A, B, C, T · All 35 tables preserved, invalid data refused, verified backup opened separately. |
| 44 | Repeated sessions, frame sample and exit | Pass | A, B, C, E · Process samples, frame callbacks, stress tests, no matching process after Quit. |
| 45 | Package privacy and expected endpoints | Pass | C, T · File and text scans plus network call-site review. No personal save or credentials found. |
| 46 | README, documentation, issue intake and build workflow | Pass | T · Links and version checked, issue areas expanded, workflow lint and package checks. |
| 47 | Artwork and reference redistribution clearance | Fail | Missing permissions and incomplete attribution. No public clearance on record. |
| 48 | Public distribution copy and security contact | Fail | Package still identifies private testing. A confidential contact for public users is unconfirmed. |
| 49 | Clean Windows 10 and 11 installations | Unverified | Physical checks were on one existing Windows 11 PC. |
| 50 | Mixed DPI, hot unplug, physical 768p, 1440p and 4K | Unverified | One panel available. Mathematical and Chromium scaling checks only for other configurations. |
| 51 | Taskbar variants and exclusive fullscreen | Unverified | Current work area and simulated insets only. |
| 52 | Native pointer drag to another app and physical click-through | Unverified | Automation lost the native contact target during drag. No conclusive external-target click or drag. |
| 53 | Every species on all four physical edges | Unverified | No complete seven-by-four manual hardware pass. |
| 54 | OS sleep and wake, overnight load | Unverified | Reboot recovery and late callbacks do not simulate actual sleep signals. |
| 55 | Login startup registration and migration | Unverified | Left Windows startup settings untouched. |
| 56 | Fully disconnected PC and packet capture | Unverified | Simulated fetch failures and local asset review only. |
| 57 | Public release, live update success and SmartScreen | Unverified | No public release, Internet-marked download or signed package tested. |
| 58 | Assistive technologies and exhaustive settings permutations | Unverified | Keyboard and accessibility-tree samples only. No screen-reader certification, exhaustive soundscape listening or all switch combinations. |
| 59 | Public repository description and link access | Unverified | Connector omitted the description field. Private targets checked by repository state, not anonymous access. |
| 60 | Real-user comprehension and trust | Unverified | One expert walkthrough. No participant study. |

**Checklist total · 46 passed, 2 failed, 12 unverified.** Both failures concern publication. The 180 automated tests passed with no skips. Thirteen distinct desktop test scenarios passed across the candidate iterations. The interrupted interaction run was repeated after the restart. The final CSS change was followed by another build, all 180 tests, the default reliability run, the full journey, the 20-cycle test, a new archive, Defender scans and direct production retests.

Reproduce with Node 22.23.1 and npm 10.9.8. Run `npm run build`, `npm test` and `npm run dist:zip`. Desktop scripts were bundled with esbuild and run with local Electron. The equivalent npm commands are `reliability-smoke` (default, `-- --journey`, `-- --cycles`), `planner-smoke` (default and `-- --full`), `smoke` (default, `-- --hidden`, `-- --restart`), `interaction-smoke`, `environment-smoke`, `inspector-smoke`, `statistics-smoke` and `progression-smoke`. The hidden and restart checks use prepared timers near completion. See [Windows checks](DEVELOPMENT.md#interactive-windows-checks).

## Real-time session

A began at about 00:49:23 local time. At the machine restart SQLite held 925,315 ms. The next boot occurred at 06:22. At about 06:24:09 I explicitly resumed from **4:35 left in Focus, 14:35 total**. The app entered Review around 06:28:44, Break around 06:33:44 and finished around 06:38:44. The long shutdown interval added no effort. This is a real-time routine in two parts with no clock acceleration. It is not a continuous half-hour soak. No phase discrepancy was visible at one-second resolution. Stored equality alone cannot measure subsecond drift.

| Phase | Planned | Saved milliseconds |
|---|---:|---:|
| Preparation | 3 min | 180,000 |
| Focus | 17 min | 1,020,000 |
| Review | 5 min | 300,000 |
| Break | 5 min | 300,000 |
| Total | 30 min | 1,800,000 |

Productive ledger **1,500,000 ms**. One harvest for 25 eligible minutes yielded five study berries. Seven notifications, 25 study XP, 80 bonus XP, four bonus berries and level 4. In C the pending delivery replayed with nine berries still in the basket. Opening Garden acknowledged the existing harvest once. Quick check returned OK.

| A · After reboot | A · Receipt | C · After replay |
|---|---|---|
| ![Resume in Focus](6c3/reboot.jpg) | ![All four phases completed](6c3/real-routine.jpg) | ![Nine berries total](6c3/rc-nine.jpg) |

[Preparation](6c3/preparation.jpg) · [End of Focus](6c3/focus-end.jpg) · [Review](6c3/review.jpg) · [Break](6c3/break.jpg) · [Expanded rewards](6c3/rewards.jpg)

## Display and visual review

One physical 1920 × 1080 work area at 100%. The overlay covered the work area, was non-focusable and stayed on top. Captured opaque extents reached x=1919 and y=1079 without crossing the bounds. Chromium's forced device scale was used for 125%, 150% and 200% in separate launches. These samples cover [recovery at 125%](6c3/crash.jpg), [receipt at 150%](6c3/outcome150.jpg) and [the baseline at 200%](6c3/scale200.jpg). Browser content at 436 × 548, 436 × 758 and 940 × 690 was also checked for overflow and reward overlap. Narrow windows need vertical scrolling. Keyboard End reached the low controls.

The [geometry regression](../tests/releaseCandidate.test.ts) tested 1366 × 768, 1920 × 1080, 2560 × 1440 and 3840 × 2160 at all four scales with a simulated 48-DIP taskbar and all four pet sizes. Each of 64 combinations sampled a one-minute route every 50 ms, including the endpoint. Coordinates and scales stayed integral and the sprite box stayed inside the work area. Each encountered pose also had a nonempty tile for every species. This does not certify physical mixed-monitor placement or every sprite frame.

## Scorecard

Same ten-point scale as the [original audit](design-audit.md). These are judgements about the tested experience.

| Category | Original | Final | Evidence |
|---|---:|---:|---|
| Overall visual design | 7 | 7 | Strong timer and garden. Six dense tabs and heavy borders remain. |
| Pixel-art quality | 8 | 8 | Legible silhouettes and intact pixel scale. Small hands still blend with props. |
| Animation quality | 6 | 6 | Accurate routes and delivery. Repeated floating and wall cycles remain visible. |
| Character accuracy | 7 | 7 | Seven recognisable poses. Trainers still share facial construction. |
| Garden design | 8 | 8 | Egg and meal feedback improved. The largest Snorlax still crowds the basket. |
| Navigation | 6 | 7 | Quick controls, tray restore and predictable returns work. Study and Trainer still replace the main tabs. |
| Usability | 5 | 7 | Confirmation, saved effort, separate bonuses, filtering, restart explanation and double-click regression checks address the original high-impact failures. |
| Accessibility | 5 | 6 | Real keyboard input, reduced motion and focusable reward actions passed. Dense text, small targets and missing assistive-tech trials cap the score. |
| Performance | 7 | 7 | Fast warm starts and accurate phase receipts. The six-process working set and short samples give no basis for a higher score. |
| Feature cohesion | 6 | 7 | Linked study, reflection, history, original courier, separate awards and Garden now reconcile in one tested journey. Rules still span multiple screens. |
| Overall product polish | 6 | 7 | Better first launch, interruption recovery and safe controls. Unsigned distribution and physical coverage gaps still affect trust. |

## Privacy, licensing and release operations

**Data flow.** Study data, settings, backups, history and generated cards stay local unless the user chooses to share them. No account or analytics call was found. Standard local exports can contain identifying details. Use fictional titles and crop to the app for bug reports. The desktop bubble can hide task titles. Photos and demos are development-only.

The [update client](../desktop/updates.ts) uses an unauthenticated GET to `https://api.github.com/repos/Bobtheman9o/PokeFocus/releases?per_page=100` on request or after explicit opt-in. The automatic schedule is limited to once per 24 hours. It sends a PokéFocus user agent and GitHub JSON Accept header. GitHub receives normal connection metadata including the IP address. No study content, account token or installed version is supplied in the request. Redirects are rejected. Only the matching repository tag URL can open in the system browser after a user action. The browser has its own session. The app does not download or execute updates. React error references and W3C namespaces in built scripts are strings, with no associated network calls identified. The private repository check returned unavailable as expected.

**Inspection limits.** Checked 752 local Markdown links and media references with zero missing paths or section targets. Checked the staged source text and built app text for common credential patterns, personal email addresses, absolute user paths and source maps. Checked tracked filenames and allowed archive entries for profiles, configuration and databases. No personal data, unneeded debug payload or credential was found in the ZIP. Expected matches in tracked files were a dependency contact, a version placeholder and a packaging guard. Sampled the promo at 12 points, read captions and metadata, and reviewed the added app-only captures. Some timer images show a monitor model. The [credits](ASSETS.md) identify fictional screenshot fixtures. These checks cannot exclude every possible secret in opaque binaries, historical media or old revisions. Git author metadata includes one local-style address outside the noreply addresses. Review the history privately before any visibility change.

| Inventory | Evidence and outstanding work |
|---|---|
| Project source | No owner-selected open-source licence. Keep the owner’s source licence decision separate from third-party rights. |
| Characters and art | Seven companions, Snorlax, trainer designs, fruit, eggs, references, garden and branding. See the [source inventory](ASSETS.md). Verify the apparent NANDO.PX signature, Metarupx credit, uncredited Red and other supplied sources, and rights for characters, names, imagery and adaptations. Drawing in code does not establish permission. |
| Icons and promotion | Sprouting clock generated locally. Historical Pikachu image remains in the README. Confirm video images, narration, effects and any music separately. Video, reference files and QA reports are outside the ZIP. |
| Fonts and sound | Jersey 10, Nunito and Press Start 2P via Fontsource, SIL OFL 1.1 notices present. Web Audio synthesises the app soundscape, effects and timer chime locally. |
| Runtime | React, React DOM and Scheduler (MIT), semver (ISC), Electron (MIT) and Chromium third-party notices ship beside the app. [Credits](../packaging/Credits.txt) and [lockfile](../package-lock.json) document scope. |
| Build tooling | Vite, TypeScript, esbuild, tsx, Prettier, pngjs, electron-builder, resedit, asar, fuses and ZIP tools. npm audit reported zero production alerts and 11 moderate development-chain entries, including builder, glob and minimatch dependencies. Review with a separate tested tooling change. This does not assess the embedded browser or Windows. |

**Repository presentation.** README now identifies the Windows ZIP under Assets, calls out source downloads and labels development demos. Its gallery remains illustrative and includes historical demo captures. The new report shows real packaged screens. [Bug intake](../.github/ISSUE_TEMPLATE/bug_report.yml) covers the journal, statistics, progression and accessibility. The [feature form](../.github/ISSUE_TEMPLATE/feature_request.yml) and [private reporting guidance](../SECURITY.md) ask for fictional examples. The connector confirmed private visibility and main but did not expose the About description. Suggested wording if missing is “A Windows focus timer with pixel-art companions, a study journal and a garden that grows as you study.”

The [Windows workflow](../.github/workflows/windows.yml) tests pull requests. The [release workflow](../.github/workflows/release.yml) has narrower path triggers, a read-only build, pinned actions and a separately gated main-only manual draft step. Tag pushes build only. Actionlint passed locally. No draft release or public artifact was requested from GitHub. See the [proposed release copy](release-v0.9.0-beta.1.md) and [owner procedure](release-process.md). Public links in that copy require future public access. Private paths were checked against the repository and history. Six existing external documentation pages returned HTTP 200. The new SmartScreen guidance was reviewed separately. No anonymous access to the private repository was claimed.

## Remaining issues and publication decision

- **P0** — No observed crash, unrecoverable corruption or data loss in the exercised paths.
- **P1 release blockers** — No documented character and reference redistribution clearance. Public support, private security reporting and distribution copy still need owner decisions. The supplied package is deliberately labelled for private use. No open P1 application defect found.
- **P2** — Windows 10 and clean-PC coverage, sleep, real mixed-DPI displays, sign-in, physical input and offline testing remain incomplete. The app is unsigned. [Microsoft’s SmartScreen guidance](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation) explains the possible warning. The working set and development audit findings warrant follow-up. Audio toggling changes the height of its explanatory text. A short window may require scrolling again.
- **P3** — Dense six-tab navigation, small secondary controls, crowded final Garden, abbreviated long menu titles, repetitive climbing poses and the large Vite bundle warning. The accessible weekly estimate briefly retained the previous placeholder after a keyboard edit. The visible total and saved value were correct.

### Before publishing

1. Keep this branch private for review. Resolve permission records and the source licence decision. Check Git author privacy, promo credits, About text, support and a private security channel. Decide whether the distribution location can be public.
2. Verify the outstanding hardware and accessibility cases on clean Windows 10 and 11 x64 machines, including offline use, sleep, startup, drag and click-through. Review the build-tool alerts. Decide whether to sign or explicitly accept unsigned warnings.
3. After approval, update private-only packaging and documentation, adjust release wording to match the actual tests and signing status, review CI and merge approved work into main. Any changed bytes require a fresh checksum, extraction, scan, launch, recovery and update checks.
4. Only with separate owner approval, use a previously unused version tag on the tested main commit and the manual draft workflow. Verify the draft includes the Windows ZIP and SHA256SUMS.txt, mark it as a prerelease, replace generated placeholders and test the actual downloaded bytes. Publish only after final owner approval.
