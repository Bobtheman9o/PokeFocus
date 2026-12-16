# PokéFocus Milestone 3 — Snorlax’s garden, berry rewards, feeding and permanent growth

Build Milestone 3 in the existing Windows app. I want finishing a study session to feel like bringing something home. Pikachu should collect a basket on my desktop, carry it into the meadow and leave it beside Snorlax. I can feed Snorlax now or save the berries for later. After weeks of studying, I should be able to see how much Snorlax has grown.

I’m a beginner. Implement the whole experience, run it, inspect it visually and refine it. Preserve the double-click launcher. Leave unrelated fixes for later.

## 1. Protect the working app and my saves

Read AGENTS.md, PROJECT_VISION.md, ROADMAP.md and README.md. Inspect the current Git status, tests, garden, overlay, real session completion path and SQLite migrations. Milestone 2 was committed at `a6eb9a0`. Preserve a recoverable local checkpoint of the current working version before editing, including any newer work. Leave unrelated files alone.

Use the existing Electron, React, TypeScript, Canvas and SQLite stack. Keep the app offline. Preserve single timers, routines, recovery, the animation viewer, movement styles, monitor selection, idle pet and click-through overlay. Protect any active study session. Use disposable profiles for development and testing. Never reset my database or put saves and backups in Git.

Feeding, rewards and growth are now in scope. Defer new companions, eggs, decorations, day and night cycles, shops, currencies, sounds, tasks, analytics, accounts, sync and packaging.

## 2. Make the garden worth visiting

Add **Garden** alongside **Timer** and **Routines** in the existing panel. Keep the small meadow preview on the timer screens. The Garden view should feel like stepping into that same clearing. Give the artwork most of the available space. Use the extra height to reveal more woodland, grass, flowers, dappled light and a foreground resting spot for the basket. Preserve the familiar composition and palette.

Inspect `art/garden-reference.webp`, `art/pikachu-reference.webp`, `art/running-reference.png`, `src/meadow.ts` and `src/Garden.tsx`. Adapt the supplied artwork and existing sprites. Draw additional scenery at native pixel resolution. Avoid stretching the current 198 × 76 preview. Use crisp pixels, grounded shadows, legible labels, cream surfaces and tactile controls. Keep the scene calm, with occasional tiny movements among the grass and leaves.

Snorlax is the focal point. Preserve the sleeping pose, rising belly, subtle paw movements and drifting Zs. Pikachu stays nearby when home. Keep Snorlax in the garden and show only one Pikachu across both windows. The preview and full garden must agree about size, basket contents and who is home.

Show berries available, a **Feed** action, lifetime berries eaten and progress toward the next size in a compact area below the scene. When the basket is empty, explain how to earn the next berry. Make the basket selectable and provide keyboard-accessible controls. I should be able to visit the garden during a run, see the current phase and remaining time, and return to the timer without changing its state. Keep recovery and unsaved editor work safe.

## 3. Make the basket handoff the highlight

Design this as one continuous sequence. After the final countdown reaches zero, Pikachu lands at the bottom left, celebrates, notices a little woven basket, crouches, takes the handle in both paws and lifts it. He adjusts his balance and runs off the desktop toward the left. He enters the meadow from the right carrying the same basket, walks up to Snorlax and sets it down. The basket settles, Snorlax stirs, and Pikachu looks pleased.

Use distinct hand-drawn poses for reaching, lifting, carrying and setting down. Keep the paws visibly connected to the handle. Give the basket a small delayed sway, maintain consistent berry colors and keep Pikachu’s face readable. Leave room inside the work area for the pickup at every pet size. Only the deliberate exit should move out of view. Show a brief, quiet message such as **+5 berries** and offer **Visit garden**.

Keep the current 640 ms initial departure inside the first lap. Extend the existing post-zero animation as needed, aiming for about 4–6 seconds overall. The timer must still finish exactly on time. Intermediate phases start immediately with no basket, full celebration or garden return. Preserve the idle-pet start and existing return when no whole berry was earned.

Never pop up the panel, take focus, intercept clicks or reveal a deliberately hidden pet. When the panel is minimized or the overlay is hidden, still credit the reward and make the delivery visible when I return. Keep a pending delivery summary until seen, including across restart. A delayed or replayed animation may show an already earned delivery, but can never award it again. If I start another session immediately, preserve the reward and let the next lap begin on time.

## 4. Use a simple reward rule

Use these as initial balance defaults. Keep the numbers together in one place so they are easy to tune later.

- Use one original red pixel berry with a green leaf. Award **one berry per five eligible minutes**, carrying 0–4 leftover minutes across completed runs and restarts. Show partial progress so short sessions count.
- A completed standalone timer counts in full. A completed routine counts Preparation, Focus and Review by phase type, regardless of custom names or order. Exclude Break. Calculate from the frozen plan once per completed run. Pauses, resets and repeated attempts add no extra minutes.
- A routine earns its basket only at final completion. Ending early or discarding an interrupted run gives no new credit. A resumed run can still earn its reward once. Never remove previously earned berries or progress. A break-only routine leaves the balance unchanged.
- Start the new economy at zero. Preserve existing records without retroactively paying out old completed runs. An interrupted run from Milestone 2 that finishes after upgrading is eligible.

With no prior remainder, both the 25-minute timer and the 3/17/5/5 starter routine earn **5 berries**. A completed 3-minute timer followed by a completed 2-minute timer earns **1 berry** in total. Completing a 17-minute timer earns **3 berries** and saves **2 minutes** toward the next one.

## 5. Let me feed Snorlax

Feeding is my choice. Let me use **Feed one** or **Feed up to 5**, showing the actual amount before I press it. Disable feeding with an empty basket and while a delivery or feeding is underway. Keep the interaction available when Pikachu is away by letting Snorlax reach into the basket himself.

Animate a complete bite. The Zs fade, Snorlax sniffs, opens one sleepy eye, brings a berry to his mouth, chews with a little cheek movement, swallows, smiles and settles back to sleep. Let the belly and paws move with the action. Add an occasional tiny heart or crumb. For several berries, use a short sequence with a clear count. Keep the animation readable at normal size and avoid repetitive long waits.

Deduct exactly the accepted quantity and increase lifetime berries eaten together. Block double spending from rapid input, duplicate requests or a stale screen. Closing the app mid-bite must preserve the committed result. If saving fails, keep the previous state and show a useful retry message. If a run finishes mid-bite, queue the visual delivery without delaying credit.

## 6. Make growth permanent and visible

Use five visual sizes at **0, 5, 30, 120 and 360 lifetime berries eaten**. The first 25-minute session should give enough berries to see the first change if I feed them all. Earning berries alone never increases size.

Keep the current recognizable sleeping Snorlax as the starting point. Author fuller silhouettes, belly shapes, paws, shadows and feeding poses for the larger stages. Keep the feet grounded, the face visible and the basket reachable. Recompose the scene as needed so the largest stage fits both views. Show a short stretch and happy settling motion when crossing a threshold. Preserve a clear visual difference between growth and ordinary breathing.

After the final stage, keep feeding available and track the lifetime total. Show a friendly fully grown message. No hunger penalties, shrinking, loss of progress or punishment for time away.

## 7. Make the save reliable

Extend the existing SQLite schema with a versioned migration and verified pre-migration backup. Preserve preferences, custom routines, session history and interrupted runs. Keep the Electron main process authoritative. Reuse the narrow, validated IPC bridge. The renderer can request feeding and acknowledge a delivery. It cannot grant rewards or set balances.

Commit the completed run and reward in the same transaction. Use the existing stable run ID and a database uniqueness constraint so repeated callbacks, restart, recovery, replay and double clicks cannot issue a second basket. Persist the balance, leftover minutes, lifetime eaten and delivery state. Make each feeding operation atomic and safe to retry. Keep reward calculations independent of animation frames, window visibility and renderer timing.

## 8. Give me a fast way to review everything

Add a clearly labeled **Garden demo** under Test mode with a disposable inventory. Let me preview the complete desktop pickup and garden delivery in under a minute, feed one or several berries, jump between all growth stages, trigger a growth event and reset the demo. Include slow playback or frame stepping for the new poses. Reuse the production art and timing.

The existing 10/30/60-second laps, four-phase Routine test, scrubbing, animation viewer and Garden demo must never affect real rewards, history, preferences, recovery or growth. No test controls should appear in the normal garden.

## 9. Verify the whole loop

- Add deterministic tests for the reward examples, leftover minutes across restarts, renamed and repeated phases, break-only routines, pause, reset, end, discard, resume, missed boundaries and duplicate completions.
- Check an empty basket, insufficient inventory, repeated feeding input, growth thresholds, the final stage, interrupted animations, database failures and a finish during feeding. Verify that lifetime eaten plus current inventory equals all berries granted.
- Migrate a disposable Milestone 2 database containing custom routines, completed history and a paused run. Verify backup restoration, no retroactive payout and exactly one reward after the restored run finishes.
- Run `npm test`, `npm run build` and `npm run smoke`. Extend the Windows checks for the new handoff timing. In a disposable profile, finish an eligible real timer, receive a basket, feed Snorlax, cross a growth threshold and relaunch. Check minimized, hidden-pet and immediate-restart cases. Confirm the overlay still passes clicks through.
- Launch through **Start PokeFocus.cmd**. Inspect the preview, full garden, carry poses, feeding and all five sizes at actual desktop scale and on a short panel. Look for clipping, floating props, overlapping sprites, duplicate characters and abrupt transitions. Iterate before finishing.
- Save a visual review sheet showing the handoff, feeding sequence and growth stages. Include a short looping preview if practical so I can review it without recording a transparent overlay.

Update README.md, ROADMAP.md, PROJECT_VISION.md and AGENTS.md. Finish with a short beginner-friendly guide explaining how to earn berries, feed Snorlax, try the demo and find the saves. Include the checkpoint, results and any limitations. Distinguish live Windows checks from simulated tests.

Begin implementation now.
