# PokéFocus Milestone 2 — Study routines and local saves

I’m ready to use PokéFocus for a complete study session. Build the next milestone in this existing Windows app. Implement, run, test and refine it. I’m a beginner, so handle the technical setup and keep the double-click launcher working.

The character art, movement, meadow and general interface are in a good place. Leave small visual fixes for later. Only change an existing animation or the desktop route if a specific problem blocks routines. Record other observations in the roadmap and keep moving.

## Start with the working version

Read AGENTS.md, PROJECT_VISION.md, ROADMAP.md and README.md. Inspect the current code, Git status and tests. Preserve a recoverable local checkpoint of the working app before editing. Check for the latest running artwork and src/gaits.ts changes in the working tree, including untracked assets. Preserve them even if they are newer than the last commit. Leave unrelated work untouched. Keep saves, backups and generated builds out of Git.

Milestone 2 is the point on the roadmap where routines and SQLite become in scope. Defer berries, feeding, growth, additional companions, tasks, subjects, analytics, accounts, cloud sync and packaging.

## The experience I want

I can still start a single 25-minute timer immediately. I can also pick a saved routine, press Start once, minimize the panel and study through the entire sequence without touching the app. Each phase gives Pikachu one complete desktop lap.

Include an editable starter routine called **Study Session**.

| Phase | Minutes |
| --- | ---: |
| Preparation | 3 |
| Focus | 17 |
| Review | 5 |
| Break | 5 |

This routine lasts exactly 30 minutes of unpaused time. At minute 3 the focus lap begins, at minute 20 the review lap begins, at minute 25 the break lap begins, and at minute 30 the routine ends. Pikachu celebrates and returns to Snorlax once, after the last lap. There is no extra time between phases.

## Keep the panel simple

- Keep the meadow, familiar timer, pixel borders, cream and green palette, legible labels and tactile buttons. Keep the existing single timer with its 1–180 minute range. Add a clear way to switch between **Timer** and **Routines**.
- Let me create, name, edit, duplicate and delete routines. Confirm deletion. Let me add, rename, reorder and remove phases. Each phase has a type, an editable display name and a whole-minute duration from 1 to 180. Allow repeated types and any order. Require at least one valid phase. Show the total as I edit.
- Use a separate editor view inside the panel, with Save and Cancel. Make it usable by keyboard and on shorter screens. Keep the main timer uncluttered.
- During a routine, give the current phase countdown the most prominence. Also show the phase name, its position in the sequence, what comes next and total time remaining. Make the phase change easy to notice without stealing focus. At the end, show a simple completion message and a way to run the routine again.
- Pause and Resume preserve the exact position. Reset returns the current phase to its beginning and waits for Start, keeping earlier completed phases. End stops the whole run and returns Pikachu to the garden. Keep the current single-timer controls working as before.

## Make each lap match its phase

Use the existing timestamp-based timing and route logic. The Electron main process owns the session. Both windows must agree even if the panel is minimized, the pet is hidden or the renderer misses several updates. Take a snapshot of the routine at Start so later edits cannot change an active run.

Use elapsed time to resolve phase boundaries. If an update arrives late, carry the excess time into the correct phase, even across several boundaries. Never restart the clock from a delayed callback. Paused time doesn’t count. At an intermediate boundary, continue from the lower-left corner into the next lap without a duplicate pet, garden round trip, full celebration or added delay.

Keep the initial garden exit inside the first phase and preserve the existing idle desktop pet behavior. The final landing and celebration happen after the timer reaches zero. Preserve movement styles, size, monitor selection and fallback, transparency, click-through and keyboard focus. Keep the animation viewer independent.

## Remember my work

Use SQLite locally through the Electron main process. Verify compatibility with the actual Electron runtime and Windows launcher. Keep the renderer sandboxed and use narrow, validated IPC. Keep the database and backups in a Git-ignored project data directory. Document the location.

- Save routines and their order, normal timer duration, movement style, pet size, preferred display and last selection. Fall back safely if a monitor is missing. Create the starter routine once on first use. If I delete it, leave it deleted.
- Store real session and phase outcomes with stable IDs. Distinguish completed and ended runs. A reset, repeated callback, restart or double click must never create duplicate completions. A standalone timer is one phase. Leave room for future rewards without awarding anything yet.
- Save progress on meaningful changes, clean quit and periodic checkpoints. If I close the app or it crashes mid-session, offer **Resume** or **Discard** next launch. Tell me the phase and time left. Wait for my choice with the timer stopped. Time while the app was closed doesn’t count. Explain the maximum progress that could be lost after a crash.
- Use versioned migrations, transactional writes and recoverable local backups. Protect existing data before migrations. Verify restoration on a disposable copy. If saving fails, show a clear message and preserve the existing data.
- Keep test laps, scrubbing, animation previews and automated checks separate from real study data. They must never change my normal preferences, replace my interrupted session or record a completion.

## Make it easy to verify

Add a short **Routine test** in Test mode. Use the same phase transitions as a real routine with four 10-second phases. I should be able to watch four laps and one final garden return in under a minute. Keep the existing test laps and animation viewer.

Add deterministic tests for the 3/17/5/5 example just before, at and after each boundary. Cover delayed updates across phases, pause and resume, reset, end, a one-phase routine, edits during a run, relaunch recovery and duplicate completion prevention. Test SQLite persistence, migration, backup recovery and test isolation with temporary data.

Run npm test, npm run build and npm run smoke. Protect any active user session. Launch the rebuilt app through Start PokeFocus.cmd. Inspect the timer, routine editor, active phase, recovery and completion screens visually. Run the short routine with the panel minimized, verify four laps and a single return, and reopen the app to check saved data. Fix issues that block this workflow. Distinguish live Windows checks from simulated tests and say what remains unverified.

Update README.md, ROADMAP.md and AGENTS.md to match what actually works. Finish with a short explanation of how to start a routine, try the 40-second test, resume after closing, and find my saves. Include the test results and any remaining limitations.

Begin implementation now.
