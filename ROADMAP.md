# PokéFocus roadmap

**Private beta candidate · 6C.3** — [Trainer progression](docs/PROGRESSION.md) with local save schema v8. The private repository uses `main` for stable work. See the [milestone history](CHANGELOG.md), [development workflow](docs/DEVELOPMENT.md) and [user guide](docs/USER_GUIDE.md).

Checked items describe implemented work. Open items under previous milestones are follow-up checks or ideas. The planning and distribution sections are future work.

## Repository and verification

- [x] Preserve the working checkpoints from `milestone-1` through `milestone-4c` and keep study data outside Git.
- [x] Add [Windows CI](.github/workflows/windows.yml) for clean installs, builds and automated tests on main and its pull requests. Keep interactive desktop checks separate.
- [x] Add [issue forms](.github/ISSUE_TEMPLATE/), [contributor guidance](CONTRIBUTING.md), [architecture](docs/ARCHITECTURE.md) and [asset provenance](docs/ASSETS.md).

## 1 · Desktop companion — working prototype

- [x] Local Windows launcher and two Electron windows.
- [x] Cream pixel-art panel with animated meadow preview, timer, pause, resume, reset, end, show/hide, minimize and quit.
- [x] Custom 1–180 minute laps, four pet sizes and a display selector.
- [x] Transparent click-through, non-focusable overlay aligned with the selected work area. Display fallback and recalculation on display changes.
- [x] Counterclockwise time-based route, bounded rests, jumps, wall grabs, ascent, overhead travel, descent, landing and celebration.
- [x] Thirteen animated poses adapted from the supplied Pikachu reference. See the [pose sheet](art/animation-review.png).
- [x] 10, 30 and 60 second tests, position slider, pose preview and live status.
- [x] Automated timing, geometry, animation and Windows overlay checks. Live 10-second test, manual pause/resume, reset, click-through and exit checks.
- [ ] Verify on separate physical monitors with different scaling, negative origins, monitor disconnection and taskbars on different edges. Check an auto-hidden taskbar while it slides out.
- [ ] Soak-test actual long sessions, Windows sleep/wake, unusual scaling and exclusive fullscreen apps. Review speed and power use on lower-end hardware.

## 1.5 · Character and movement — implemented

- [x] Continuous pear-shaped standing silhouette, small tucked paws, expressive blinks, ear and tail movements, washing, yawns and cheek sparks.
- [x] Separate eight-frame walk and ten-frame quadrupedal run with distance-driven footfalls. Added a hop, transitions to standing, alternating grips, a one-paw look down and corner actions.
- [x] Continuous, Natural and Energetic movement styles with bounded changes in speed. Natural is the default.
- [x] Sleeping Snorlax in the original meadow, moving belly, shadow and drifting Zs. Pikachu runs out at Start and returns after landing and celebrating. The idle desktop switch still works.
- [x] Independent viewer with 24 clips, frame stepping, speed controls, pixel grid, walk/run comparison and a camera following the real scheduling algorithm.
- [x] [Updated sprite review](art/animation-review.png), [control panel](art/control-panel.png) and [test mode](art/test-mode.png). Live 10-second Windows laps and direct click-through checks.
- [x] Sampled full schedules at 50 ms intervals for all three styles. These are simulated time measurements at a 1920 × 1080 work area and 2× size. Ground walk time excludes the initial garden exit. Longest stop counts repeated rounded desktop coordinates on any edge.

| Minutes | Natural ground time walking | Longest Natural stop | Longest stop across styles |
| ---: | ---: | ---: | ---: |
| 3 | 79.5% | 1.10 s | 1.10 s |
| 5 | 72.7% | 1.85 s | 1.85 s |
| 17 | 72.7% | 2.30 s | 2.30 s |
| 25 | 70.4% | 2.40 s | 2.60 s |
| 50 | 74.0% | 2.75 s | 3.25 s |

- [ ] Collect owner feedback on the walk cadence, grip transitions and how often the quiet gestures occur. Fast test laps cap the animation rate for readability, so foot contact can slide at high speeds.

## 2 · Routines and local saves — implemented

- [x] [Reusable routines](art/routines.png) with custom phase names, types, durations and order. The editable Study Session runs for 3, 17, 5 and 5 minutes. Single timers remain available.
- [x] Each phase gets one lap, with the initial exit inside the first phase and [one celebration and return](art/routine-complete.png) after the last. Reset preserves earlier laps.
- [x] Local SQLite preferences, ordered routines, run snapshots and completed or ended phase records. Added schema migrations, verified rolling backups and paused recovery with Resume or Discard.
- [x] Isolated 40-second Routine test. Checked all four edges on each of four live laps while minimized, one final hide, and click-through on the Windows desktop. Checked a custom routine across a clean quit, restart, automatic phase change, reset, forced test-process interruption and discard.
- [x] Simulated the full 30-minute schedule and delayed callbacks. Tested transaction failure, migration and restoration on disposable data. Checked the editor in a reduced 436 × 548 window. Physical multi-monitor checks and longer soak tests remain open under milestone 1.

The checkpoint tag `milestone-2` at `8a26bef` includes the garden brief. Keep a version 2 database copy with that build if rolling back.

## 3 · Garden and rewards — implemented

- [x] Expanded the timer meadow into a woodland clearing. The two views share the same characters, basket and growth. A running timer stays accessible from the garden.
- [x] Added a [woven basket pickup and delivery](art/garden-preview.gif), seven pixel berry designs, a shared inventory, a five-minute reward with carryover, and saved delivery summaries.
- [x] Added voluntary feeding, a [sleepy bite, happy stretch and five sizes](art/garden-review.png). The Garden demo has separate practice berries, stage selection, growth and half speed.
- [x] Tested a five-minute Windows timer while minimized with four berries already in a disposable profile. Earned one, restored the panel, fed five, crossed the first threshold and verified the save after relaunch. Checked click-through, the complete handoff, all five sizes and a reduced 436 × 548 panel. Used nearly complete recovery fixtures for hidden-pet and immediate-restart checks.
- [x] Simulated the longer plans, interrupted sessions, migration and restoration, duplicate callbacks, failed writes, mid-bite completion and lifetime totals past 360. Physical multi-monitor, unusual DPI and long sleep/wake sessions remain open.

## 4A · First collection and egg — implemented

- [x] Preserved the Milestone 3 build at tag `milestone-3` (`f491710`). Schema v4 backs up v3 before adding the collection and linking resumed runs to Pikachu. Completed history stays intact.
- [x] Added the [Pokédex](art/pokedex.png), companion registry, favourites, nicknames, acquisition dates, individual study totals, session counts, friendship levels and cosmetic badges. The companion at the start keeps credit through recovery and switching.
- [x] Drew [five egg designs](art/collection-review.png). [Hatching](art/hatching.gif) is manual and saves before playback.
- [x] Tested time eligibility, failed writes, repeated inputs, version 3 restoration, interrupted hatches and demo isolation with disposable profiles. Inspected full and compact Windows layouts. Captured all four edges of a ten-second lap. Checked shutdown mid-hatch and two relaunches with a seeded almost-complete run.

## 4B · Collection and personalisation — implemented

- [x] Added [six companions](art/companions.gif) from the supplied references, a choice of new eggs, practice couriers, and compact two-paw basket grips for Pikachu. The pre-expansion checkpoint is `milestone-4a` at `0ba91e9`. The expanded collection keeps schema v4.
- [ ] Add a user-facing sprite import workflow when the supported art formats are defined.

## 4C · The living garden — implemented

- [x] Synchronise both views with five [local light palettes and four seasons](art/environment-review.png). Add seven offline weather patterns, manual overrides, particle controls and reduced motion.
- [x] Animate the woodland, evening lights and [rain](art/environment.gif). Share contextual reactions across all seven companions. Reserve the foreground for study, feeding, deliveries and egg reveals.
- [x] Unlock nine permanent decorations from completed productive study. Add Garden → Customise and opt-in procedural soundscapes, interface taps and a completion chime.
- [x] Add an isolated Environment demo with a 72-second day, all sizes and companions, and clean PNG export. Pause garden drawing while hidden.
- [x] Preserve the 4B code at `milestone-4b` (`f4dd1b5`). Back up schema v4 before adding the v5 settings table. Check earlier study receipts without altering existing rewards.
- [x] Tag the working build at `milestone-4c` (`3dadbd8`). Verify seasonal palettes, decoration clearance, photo export, hidden rendering, the muted completion chime and save migration in disposable profiles.

## 4D · Interactive desktop companions — implemented

- [x] Clip a separate non-activating Windows input window to opaque sprite runs. Keep speech and effects click-through and retain full Ghost mode.
- [x] Project the current clock, next phase, routine time and idle friendship from the session and collection. Add confirmed quick controls.
- [x] Add surface-aware greetings, individual double-click effects, petting, temporary annoyance, pickup and smooth return. Preserve the underlying route and all reward rules.
- [x] Provide adjustable interactions and an isolated seven-companion demo with four edges and a frozen route.
- [x] Verify typing, selection, scrolling, transparent gaps, release, hover and menu behaviour on a Windows desktop.
- [ ] Check physical mixed-DPI displays and unplugging a monitor during a drag. Phase skipping needs explicit skipped outcomes and credit rules before it can ship.

## 5A · Study planner — implemented

- [x] Add a resizable journal with Today’s Top 3, subjects, task editing, subtasks, recurring work, individual daily targets, agenda and calendar.
- [x] Launch the existing timer with optional task, subject, routine and companion choices. Show task context on hover with an optional privacy control.
- [x] Keep productive intervals across early stops, restarts and recovery. Preserve the completion rules for berries, eggs, friendship and decorations.
- [x] Offer an optional reflection after delivery and a disposable accelerated planner demo. Restore Desktop pet visibility on leaving Test mode.
- [x] Verify the v5 backup, v6 upgrade and restoration using disposable saves.

## 5B · Study statistics — implemented

- [x] Add an interactive time chart, [subject comparisons](art/stats-subjects.png), calendar and hour heatmaps, searchable history and animated companion podium.
- [x] Reuse saved intervals, frozen run labels and actual rewards. Show known legacy receipts and record new goal schedules, run offsets and growth dates after a verified upgrade.
- [x] Add weekly targets, protected rest days, streaks and a [weekly recap](art/stats-weekly.png) with local observations and export.
- [x] Check the fictional demo, a 10,000-session SQLite benchmark, responsive layouts, keyboard use and export privacy.

## 5B.5 · Character anatomy and animation — implemented

- [x] Redraw all seven companions across desktop travel, interactions, garden idle poses and basket delivery. Keep the 48 × 48 stage, route clock and saves.
- [x] Match the clickable area to the new silhouettes and leave decorative effects click-through.
- [x] Add frame inspection in Test mode and preserve the [original and revised gallery](art/review/README.md).
- [x] Owner approved the [artwork review](https://github.com/Bobtheman9o/PokeFocus/pull/5). Tagged `milestone-5b.5` at `2ddbed0`.

## 5C · Trainer progression — implemented

- [x] Add a [Trainer Card](art/trainer-card.png) with selectable avatars, styles, three pinned trophies and private PNG export.
- [x] Credit recorded productive time once, carry fractional minutes, and separate bonus berries from study harvests.
- [x] Offer 100 levels, daily quests, weekly challenges, 64 permanent achievements, garden effects and optional notifications.
- [x] Exercise progression in disposable profiles and an in-memory demo.

## 5C.5 · Trainer art and collection · Integrated

- [x] Make the [seven Pokémon](art/companions.png) obtainable starting with Pikachu. Offer Squirtle, Charmander or Bulbasaur for the first 30-minute incubation.
- [x] Draw [four animated trainers](art/trainers/README.md) and export the new card with the equipped companion.
- [x] Verify all three starter choices, full friendship and achievement completion, desktop study, statistics and trainer exports.
- [x] Integrated through [PR 7](https://github.com/Bobtheman9o/PokeFocus/pull/7).

## 6A · Design audit

- [x] [Review the Windows experience](docs/design-audit.md) before optimisation and packaging. Integrated through [PR 8](https://github.com/Bobtheman9o/PokeFocus/pull/8).

## 6B · Reliability, performance and polish

- [x] 6B.1 · [Session safety, reward layout, journal and incubation](docs/milestone-6b1-report.md) integrated through [PR 9](https://github.com/Bobtheman9o/PokeFocus/pull/9).
- [ ] 6B.2 · Profile CPU, private memory, rendering and background wake-ups on representative hardware.
- [ ] 6B.3 · Refine companion movement, trainer anatomy, garden highlights and feeding poses.

## 6C · Portable Windows build and release

- [x] 6C.1 · [Build and test the private standalone ZIP](docs/milestone-6c1-report.md), tray, recovery, update paths and application identity.
- [ ] Resolve artwork permissions, project licensing and signing. Test on clean Windows 10 and 11 x64 machines.
- [x] 6C.2 · [Automate portable builds and add opt-in update checks](docs/milestone-6c2-report.md).
- [x] 6C.3 · [Test the private release candidate](docs/milestone-6c3-report.md) and prepare [proposed release notes](docs/release-v0.9.0-beta.1.md).
- [ ] Obtain owner approval, review Git history and artwork rights, confirm a private security contact and verify the actual draft download before publishing.
- [ ] Verify scaling, accessibility, clean shutdown and recovery across supported Windows configurations.
