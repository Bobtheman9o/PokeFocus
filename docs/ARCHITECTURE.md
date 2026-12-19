# PokéFocus architecture

[Home](../README.md) · [Development](DEVELOPMENT.md) · [User guide](USER_GUIDE.md)

PokéFocus runs locally on Windows. The Electron main process owns the session and database. All views draw from the same clock, so a minimised panel or a slow frame cannot award extra berries.

## Runtime boundaries

```text
Start PokeFocus.cmd (development) or PokeFocus.exe (packaged)
  └─ desktop/start.ts → desktop/main.ts
       ├─ Study → Saves → profile root / data / study.sqlite
       ├─ panel   ← snapshots / commands → React controls and garden
       ├─ overlay ← snapshots             → transparent companion canvas
       └─ Contact → shaped input window and transient quick menu
```

| Boundary | Responsibility |
| --- | --- |
| [Main process](../desktop/main.ts) | Single-instance lock, display selection, window lifecycle, command checks, timer wake-ups, saving and fixed-format photo export |
| [Study](../desktop/study.ts) | Library selection, the active run, companion assignment, test-mode isolation, recovery and snapshots |
| [Preload](../desktop/preload.ts) | A narrow bridge to subscribe to snapshots and photo results and send typed commands from the panel |
| [Renderer](../src/index.tsx) | React controls in the panel, or the `#overlay` canvas on the chosen display |
| [Storage](../desktop/storage.ts) | One synchronous SQLite connection, transactions, migrations, backup checks and persistent state |

All renderers use a sandbox with context isolation and disabled Node integration. [The content security policy](../index.html) keeps scripts and assets local. Navigation, renderer-created windows, webviews and permission requests are denied. Only the panel’s main frame sends general commands. Each interaction channel checks the expected window and frame. Renderers receive no database handles, arbitrary file paths or raw Electron APIs.

The overlay covers the display’s usable `workArea`, including its origin. It is transparent, frameless, non-focusable, click-through and hidden from the taskbar. Showing it uses `showInactive` and restores always-on-top behaviour. The panel can be minimised independently. Closing it saves and quits by default. In the packaged version the user may opt into hiding it instead.

## Desktop input on Windows

1. [DesktopPet](../src/DesktopPet.tsx) keeps projecting the route, including while held. It tests the current 48 × 48 RGBA frame, in physical pixels, against temporary pointer samples relative to the selected work area. Samples stay inside the app. No cursor history or global hooks are used. Ghost stops sampling.
2. [Contact](../desktop/contact.ts) validates the frame description, rebuilds the same sprite in main and clips a small, non-focusable window using [Electron setShape](https://www.electronjs.org/docs/latest/api/browser-window#winsetshaperects-windows-linux-experimental). [Silhouette conversion](../src/touch.ts) intersects contributing physical rows and rounds opaque runs inward in display-independent units. Windows can enforce a minimum window size. The native region keeps even the unused parts of that window click-through. Never pass an empty shape, which would restore a rectangle.
3. Keep the visual window permanently mouse-transparent, including effects and speech. Refresh input as frames move. A short lease, display changes, hide, invalid bounds, missing frames, renderer failure and Ghost all release the region. Unsupported platforms fall back to click-through. The input window observes its own Windows mouse activation message because Windows can consume the first press on a non-activating window.
4. [Gestures](../src/gestures.ts) separates single and double presses, counts rapid taps, requires reversals in screen and sprite coordinates for petting and uses a six-unit drag threshold. Capture cancellation returns to the moving target. Corner and finish clips have priority. Only the intentionally opened [quick menu](../src/TouchPanel.tsx) takes focus. Blur, Escape and action selection close it. Main checks the session and phase again and dispatches existing commands. There is no skip command.
5. Full, Study and Ghost preferences share the validated v5 environment settings object. Old v5 records receive defaults when read. Test preferences and the seven-companion lab stay in memory. All displays use the existing session projection. The lab can freeze the drawn position independently.

## One clock and one run plan

1. [Routine validation](../src/routines.ts) checks ordered phases and whole-minute durations. A real start freezes the plan and the companion for that run.
2. [Session projection](../src/session.ts) adds the stored elapsed milliseconds to time since the last start or resume. It finds the current phase, progress and remaining time from this single total. Reset rewinds only the current routine phase.
3. [Route geometry](../src/route.ts) maps progress to the perimeter in physical pixels. Distance drives stride, elapsed time drives smaller gestures. The first 640 ms of a garden departure belong to the timer. The overlay uses a 48-pixel sprite cell and whole-pixel scaling.
4. Main schedules boundary checks and saves active work every five seconds, on meaningful changes and at normal quit. A delayed callback can cross multiple phase boundaries. After a restart, unfinished work waits for Resume or Discard.
5. The final completion transaction runs before the reward animation. A normal return uses a 2.1-second celebration. A basket delivery uses a 3.1-second desktop pickup and a 2.4-second garden arrival. [Garden state](../desktop/garden.ts) can queue playback behind a bite or replay an unseen arrival.

The clock uses system timestamps. Manual clock changes and sleep/wake behaviour are important edge cases.

## Storage and migrations

[The entry point](../desktop/start.ts) selects `%LOCALAPPDATA%\PokeFocus` for packaged launches. [Windows controls](../desktop/windows.ts) own a single tray, sign-in registration and panel visibility. Status is projected on menu open. Session commands recheck the run and phase. A suspend event pauses before sleep and the app updates both window layouts on resume. The separate `windows.json` file uses a flushed temporary write and rename. The development profile lives under `.local/seven/`. The save database is `.local/seven/data/study.sqlite`. Each migration appends to the schema array and updates SQLite’s `user_version`. Before upgrading an existing database, the app uses `VACUUM INTO` and checks the copy with `PRAGMA quick_check`. Migration backups are separate from the three newest regular copies.

| Added in | Tables | Contract |
| --- | --- | --- |
| v1 | `library` | Validated preferences and ordered routines |
| v2 | `runs`, `phases` | One active run, independent plan, one outcome per run and phase ordinal |
| v3 | `garden`, `harvests` | Inventory, carried minutes, lifetime eaten, revision, unique reward per eligible run and delivery acknowledgement |
| v4 | `friends`, `equipment`, `eggs`, `run_partners` | Collection, equipped friend, at most one active egg and original companion per run |
| v5 | `environment` | Optional single row of validated local preferences. A missing row uses defaults. |
| v6 | `planner`, `subjects`, `tasks` | Local goals by weekday, daily pins, privacy, calendar horizon, ordered subjects and tasks with unique series dates |
| v6 | `run_context`, `productive`, `reflections` | Frozen identifiers and labels, timestamped effort by attempt, optional answer per completed linked run |
| v7 | `goal_history`, `run_clock`, `growth_dates` | Effective local schedules and weekly override, available run offsets and partial tracking flag, dates of new feeding thresholds |
| v8 | Trainer, XP ledger, quest instances and receipts, trophy cabinet, style ownership and pending summaries | [Trainer progression](#trainer-progression) |

A failed transaction rolls back. A damaged or newer database must be preserved. [Restore a verified copy](USER_GUIDE.md#find-your-saves-or-restore-a-backup) in a fresh folder when needed. A Git tag restores code only.

### Study journal and time attribution

[Journal](../src/Journal.tsx) and [forms](../src/JournalForms.tsx) use [local date helpers](../src/planner.ts). The main process controls the resizable panel and restores its previous compact bounds. Only the panel receives the planner. Desktop snapshots omit the journal and strip the active title when privacy is on.

[Planner storage](../desktop/planner.ts) validates edits before writing. Subject and task records use stable UUIDs and ordered JSON with subtasks, dates, preferences, recurrence and completion state. The original task anchors a series. A unique series and occurrence date prevents duplicate expansion. A moved occurrence keeps its original key. Edited, started, completed, archived and explicitly deleted copies are protected from regeneration. Deletion retains a tombstone. Date iteration uses local noon and calendar arithmetic, independent of DST day length.

A focus request supplies identifiers and a duration. Main checks subject membership, routine, minutes and companion ownership, then freezes identifiers, names, colour, estimate, routine and partner. Renaming or archiving a record does not change run credit. An ordinary timer uses empty associations. The temporary focus overrides expire after the return animation. The last real pet visibility lives separately from disposable test scenes.

1. In the run transaction, read the previous saved position. Project the live session up to the command timestamp, capped at the end. On a pause or rewind use the clock before the transition.
2. Intersect the new interval with productive phases only. Store elapsed start, duration in milliseconds, phase ordinal, kind, UTC start, local date and starting UTC offset. Split at local midnight and UTC offset changes. Coalesce successive checkpoints only when both the run clock and the wall clock are contiguous in the same attempt, phase, local date and offset. Daily and subject totals come from these rows.
3. The key `(run_id, attempt, from_ms)`, persisted elapsed position and immutable terminal status protect against duplicate callbacks. Phase restart banks the old attempt before incrementing its counter. A single timer reset ends the old run. Replaying a minute adds one genuine minute of effort but gives no extra reward credit.
4. Recovery resumes from the last saved bank with a fresh start timestamp. After a crash the unsaved tail can be lost. Closed time and unobserved historical intervals are never estimated. Interrupted runs keep their status and effort. Reward logic uses the existing completed phase receipts separately.
5. The same completion transaction queues an optional task reflection. The panel waits until delivery has settled. Only the first answer is accepted. A manual check or reflection cannot add time or trigger a harvest.

The Study planner demo creates its own SQLite database in memory and closes it on exit. Mode-checked commands cannot write preview work into normal storage. Its accelerated laps use the same phase clock and separate sample balances.

### Reward invariants

- Terminal outcomes are immutable. Only a new eligible completion inserts a harvest. [Rewards](../src/rewards.ts) sum Preparation, Focus and Review, add carried minutes and grant one berry per five minutes. Breaks and abandoned sessions yield no ordinary harvest.
- The same transaction updates the garden, assigned friend and incubating egg. Historical sessions never receive retroactive berries or friendship. Decoration thresholds use the sum of verified, fully completed productive phases in completed runs, including older history.
- Feeding checks both the revision and the permitted amount inside a transaction. Available berries plus lifetime eaten equals the total granted. The five growth sizes follow lifetime eaten.
- [Collection storage](../desktop/collection.ts) records the new friend and hatch result together before the reveal. An unseen discovery survives closing the app. Acknowledging a delivery or discovery does not issue it again.

### Starter choices

[Collection rules](../src/collection.ts) feed both the picker and the [SQLite transaction](../desktop/collection.ts). A new profile owns only Pikachu and starts with an empty nest. The first selection offers three 30-minute Common eggs. Subsequent choices exclude owned species and use their normal times. The hatch transaction checks species, rarity and duration again. Trophy thresholds and card totals use registry length.

## Session review

The study controller builds a panel-only review from the frozen context and committed productive intervals. A restart command carries the run ID and phase index. On acceptance the existing attempt ledger banks time and resets the phase paused. The review lasts until dismissal, a subsequent session or app exit. Pending reward entries may include the run ID to distinguish session bonuses from earlier awards. Older entries remain readable. The notice total comes from the XP ledger and acknowledgement only clears presentation rows.

## Trainer progression

[Trainer poses](../src/trainers.ts) rasterise 96 × 128 contours with whole-pixel offsets. The panel plays individual idle and celebration beats only while visible. Reduced motion fixes the pose. A separate export canvas renders a deterministic standing frame, including the equipped partner and the three showcase slots.

[The main-process ledger](../desktop/progression.ts) settles in the same transaction as the action that produced the effort, task, hatch or feeding change. The panel receives only committed state. The desktop overlay gets no trainer profile. The [balance module](../src/progression.ts) holds thresholds, objective rules, permanent badge identifiers and cosmetic choices.

- `xp_awards` keys time credits by cumulative whole minutes. It also stores uniquely keyed achievement and quest bonuses. The v8 migration records prior span lengths in `trainer_prior` so extending a restored interval counts only new time for quests.
- `quest_definitions` and `challenges` store the chosen objectives by period, start date and slot. `replacements` limits swaps to one per day. `trainer_tasks`, `trainer_focus` and `completed_study` store qualifying completions. A late checkpoint processes earlier local dates crossed by the run before publishing the latest view.
- `quest_completions` and `bonus_berries` share a unique key. Available plus eaten equals the sum of harvests and bonus credits. Only harvests animate basket deliveries. The statistics companion page shows both sources, while run history keeps the original per-session harvest.
- `trophies`, `cosmetics`, `outfit` and `trainer` separate permanent unlocks from appearance and preferences. `trainer_notices` is a durable queue. Acknowledging a group removes only rows through its last ID. The demo uses a separate in-memory database.
- [Trainer Card export](../src/trainerArt.ts) draws directly into a fixed canvas. The main process validates the sender, view and pixel length and owns the Save dialog.

## Statistics and history

The [panel bridge](../desktop/statistics.ts) checks the sender, main frame, open journal, mode and [request shape](../src/statistics.ts). Only the panel can request reports. A main-process [worker](../desktop/statWorker.ts) owns the fixed read-only SQLite connection while the journal is open. It reads a consistent snapshot, checks SQLite data_version for changes and caches the last query for a 15-second clock bucket. Refresh follows journal changes, filters and date changes. No statistics travel with the desktop snapshot.

The [projection](../desktop/statsData.ts) joins one-to-one run records. It reads receipts and productive intervals separately, preventing a phase-by-interval multiplication. The [aggregator](../desktop/analytics.ts) uses raw recorded milliseconds, local dates and offsets. Splitting at hour boundaries assigns both occurrences of a repeated hour to that hour. Never manufacture intervals for older receipts. Pre-v7 start and end times use matching span offsets when available and otherwise the local zone. Task completion and companion acquisition dates use the local zone for their stored timestamps.

Group subjects by stable ID and keep frozen names searchable. A time range selects matching intervals and run endpoints. Terminal counts use the end date once. The previous window stops at the equivalent local time during an incomplete period. Completion rates divide completed runs by completed plus interrupted runs. Estimates pair the lifetime effort for each completed task with its positive estimate. Partner, routine and outcome filters restrict tasks to those associated with matching sessions. Active tasks and friendship are current values. New goal schedules start on their recorded date. The v7 migration seeds the known schedule on upgrade day only. New growth dates commit with feeding.

Habits require three active days and five sessions to highlight a time pattern. A weekly subject comparison requires two active days and two tracked sessions for the subject per period and a change of at least ten minutes. Further notes use five terminal results, three paired tasks or three known goal days with at least one success. At most three appear. The rules run locally.

Only answered notes can be revised through the statistics write path. The [demo](../desktop/statsDemo.ts) builds fictional data in memory without opening the real database. [Exports](../desktop/statExports.ts) protect text against spreadsheet formulas and default to omitting titles and notes. CSV uses the complete matching set. PNG accepts a fixed 960 × 680 bitmap. The native dialog owns the destination. No raw file handle, SQL or renderer-supplied path crosses the bridge.

## Rendering and sound

- [Companions](../src/companions.ts) maps species to movement styles, frame timing, poses, carry art and badges. [Clips](../src/clips.ts), [pixel primitives](../src/pixels.ts) and [shared drawing](../src/drawing.ts) keep frames crisp. Cache keys include pose exposure, direction and accents.
- [Anatomy](../src/anatomy.ts) places shaded pixel rows and derives planted and lifting positions from stride frames. [Wall poses](../src/wallArt.ts) handle support and turns for Pikachu, Squirtle and Charmander. [Species-specific limbs](../src/friendLimbs.ts) include flippers and vine grips. [Basket grips](../src/grips.ts) follow the handle bends on the existing 64 × 48 delivery stage. The release after a drag tucks the feet within the existing 440 ms return.
- The sprite cache holds up to 256 rendered frames. Frames without effects use their own alpha for input. A weak map associates layered frames with a body mask that excludes decorative pixels. Both the desktop renderer and native contact window use `hitSprite` for the same pose, direction, time and accent. This keeps vines, bubbles and stars click-through.
- [GardenFrame](../src/gardenFrame.ts) caches the meadow terrain, material palettes and lighting for the timer and expanded clearing. [Environment](../src/environment.ts) resolves local time, season and weather. Offline forecasts use repeatable two-hour blocks and 16-minute transitions.
- [Atmosphere](../src/atmosphere.ts) and [decorations](../src/decorations.ts) draw behind the nest and [foreground](../src/clearing.ts). Delivery, feeding, growth and hatching take priority. [Visibility handling](../src/visible.ts) cancels hidden drawing and redraws from current time on restore.
- [Sound](../src/sound.ts) creates a panel-only Web Audio graph when enabled. Ambience, interface and completion gains are independent. Background ambience can continue while drawing is suspended.

## Practice and export

[Inspect](../src/Inspector.tsx) shares [frame selection](../src/inspection.ts) with the [gallery renderer](../tools/anatomy.ts). Both use the production registry and a fixed [5B atlas](../art/review/baseline.png) for comparison. The panel loads the atlas on demand. A second clip follows the fraction of the primary cycle, independent of the study clock.

The [animation viewer](../src/Viewer.tsx) has a private playhead. Practice inventory and [collection changes](../desktop/practice.ts) stay in memory. The [Environment demo](../src/EnvironmentView.tsx) uses temporary settings, stage and companion choices. The main process accepts a fixed 198 × 180 RGBA bitmap only in Test mode and writes its own PNG filename under `.local/seven/photos/`.

The automated suites use temporary databases. The interactive test entries start separate Electron profiles. See [the test matrix](DEVELOPMENT.md#testing) before changing any of these boundaries.

## Optional release checks

The [main-process checker](../desktop/updates.ts) runs only for packaged launches. It asks the public GitHub Releases endpoint for up to 100 releases without authentication, redirects, cookies or study data. The 8-second timeout and response size limit bound a check. A separate atomic `updates.json` in the packaged profile stores channel choices, attempt and success times, a short release summary and dismissals. No schema change is involved.

Only the panel receives [update state](../src/updates.ts). Commands carry validated actions and version strings. Main constructs a URL from a fixed repository and a checked version. The [inline notice](../src/UpdateViews.tsx) renders text only and has no independent window, timer control, download or execution capability.
