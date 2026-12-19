# PokéFocus · Milestone 6 design and usability audit

**19 December 2026 · Windows · Review only**

Baseline [5C.5](https://github.com/Bobtheman9o/PokeFocus/commit/dff6790524e05ca0b4422aa8390b2437662d86e5) · Four trainers · Seven companions · Five Snorlax sizes

## Overall assessment

**6/10 for polish.** I'd happily start a study session here. I would hesitate before ending one. The giant clock, little courier and sleeping Snorlax make a convincing handheld study toy. The product loses that clarity precisely when a student needs reassurance. End appears to erase a session, a finished task still offers Start Focus, and a badge can hide a control while leaving it clickable.

**First use without a manual** works for starting a 25-minute timer. I could not predict from the opening view that the pet would appear with its switch off, how to connect work to a task, or why a short session could earn two berries before the five-minute meter filled. It took a trip through History, Trainer and Garden to piece those answers together. This assessment comes from one expert walkthrough on fresh profiles. A first-time student study would be needed to measure success rates.

**Recommendation** — address accidental input and session outcomes first. Keep the warm palette, prominent clock, small garden and physical buttons. Resist adding another dashboard. Put the explanation where each decision happens.

| Category | /10 | Reason |
|---|---:|---|
| Overall visual design | 7 | Strong, recognisable shell. Six competing tabs and repeated heavy outlines weaken hierarchy. |
| Pixel-art quality | 8 | Crisp expressions, trainer outfits and landscape detail. Several small hands disappear against props. |
| Animation quality | 6 | Good run arcs and delivery timing. Wall poses and repeated floating cycles show the mechanism. |
| Character accuracy | 7 | All seven silhouettes read quickly. Four trainers share too much facial construction. |
| Garden design | 8 | The strongest setting. Size 5, weather, accessories and the basket compete in the same patch. |
| Navigation | 6 | Fast timer access. Journal and Trainer replace the navigation and change window size. |
| Usability | 5 | The basic timer is easy. Stopping, reviewing, filtering and understanding rewards take detective work. |
| Accessibility | 5 | Keyboard, focus and motion options help. Small targets, hidden controls and dense charts still exclude people. |
| Performance | 7 | Accurate observed phases and responsive tested paths. A large working set for a background study tool. Short samples only. |
| Feature cohesion | 6 | Time, tasks, XP, friends and berries share a save. Their different rules are explained on different screens. |
| Overall product polish | 6 | The craft is visible. The most consequential transitions still need a reliability pass. |

Scores are design judgments. A 5 means usable with recurring friction, 7 means solid with visible compromises, 9 would require consistent behaviour in the stressful cases too.

## Evidence that changes the release order

**P0** means critical functionality, such as a lost save or a timer that cannot finish. **P1** means a major interaction or visual failure. **P2** means noticeable friction or polish debt. **P3** means optional refinement. No P0 reproduced. This does not rule out failures outside the tested cases.

### P1 · The badge lets a click reach an invisible control

| Before input | One click inside the badge | After the badge clears |
|---|---|---|
| ![Finished timer showing 00:00 and a badge](audit/after.png) | ![02:00 appears while the badge is still covering the controls](audit/afterClick.png) | ![Duration is now two minutes, with the plus button visible](audit/revealed.png) |

**Reproduced in Electron.** At simulated 200% in a 435 × 528 logical viewport, resume a disposable 1-minute timer banked at 58 seconds. Wait for Off we go. The badge covers Duration and Pet size. Renderer hit testing found the minus, input, plus and four size choices beneath the opaque artwork. I sent one mouse down/up at logical (387, 423), well away from Skip. The timer duration changed from **1 to 2**. The second image shows the clock resetting underneath the award. This was an actual app input event with synthetic coordinates. I did not infer the result from a screenshot.

[Reward styling](../src/trainer.css) fixes the notice to the bottom, permits pointer events to pass through its collapsed body and re-enables its own buttons. The [real two-minute level-up](audit/done.png) also covered the routine controls. I did not test a hidden End under that notice.

**Acceptance** — reserve space for the award or move it clear of controls. Only visible targets should react. Verify clicks, Tab and Enter across collapsed, expanded and reduced-motion states at 435 × 528, 436 × 758 and wide layouts. Keep the external desktop overlay click-through. This bug is inside the panel.

### P1 · Ending work means different things in different places

| Paused on phase 1 | Immediately after End | What the pet menu tells you |
|---|---|---|
| ![Paused with 24:55 remaining](audit/pause.jpg) | ![Reset to a fresh 25-minute phase with no explanation](audit/end.jpg) | ![End now explains saved time and no session reward](audit/quickEnd.png) |

**Observed by hand.** I created Chemistry warmup, ran Focus, paused and pressed End in the panel. The time jumped back to 25:00. No confirmation, saved-time message or recovery action appeared. [History](audit/history.jpg) later showed **Interrupted**, 5.299 seconds studied and no reward. **Separate integration check** — the pet's End and [Restart](audit/quickReset.png) both provided a safe return. A click on a future segment in the paused strip did nothing. The [strip is informational](../src/RoutineViews.tsx).

[Session handling](../desktop/study.ts) treats Reset on a single timer as an end, while a routine reset restarts a phase. **Acceptance** — name the specific action, reuse the existing consequence text wherever work is at risk, offer Keep studying, and show time retained on exit. Idle End should not look actionable. Verify both timer types, running and paused, from both entry points.

### P1 · Finishing one task makes a different plan look current

| Zero | A few seconds later | After saving the reflection |
|---|---|---|
| ![Zero with Start and truncated task](audit/zero.jpg) | ![Prior Chemistry warmup routine restored below Session complete](audit/reflection.jpg) | ![Second award lists the first badge again](audit/task-reward.jpg) |

**Observed by hand.** From a pinned task I chose a 1-minute single timer instead of the suggested 30-minute routine. Zero showed Start. The app returned to the previous routine, showing Focus, 25:00 and phase 1/2 under a slim Reflect button. The badge occupied the pet footer. [Reflection](audit/reflect.jpg) correctly showed 1 productive minute and zero berries. The first message said +5 XP, 6 total. The next said +10 XP, 11 total and listed Off we go again. [Relaunch](audit/restart.jpg) showed that pending summary again. The [trainer card](audit/trainer.jpg) still said 11.

**Source check** — [pending notices](../desktop/progression.ts) accumulate until acknowledged. The two badges and one minute reconcile to 11. There is no evidence of duplicate credit. **Acceptance** — keep the finished task name and duration together with Reflect and the reward breakdown. Label the restored routine as the next plan. Show one running total, mark earlier awards as included, and use a dismissal label that makes it clear the reward is kept.

### P1 · The journal can look empty or ask for finished work again

![A checked, struck-through Top 3 task still has a green Start Focus button](audit/today-done.jpg)

**Observed by hand.** Finished the task → Save left the crossed-out item in Top 3, occupying a slot with an active green Start Focus next to it. The daily count was correctly 1 of 1. Keeping a pin may be intentional. The invitation to continue conflicts with the completion choice.

**Reproduced in integration.** Create a task, open All tasks, choose Urgent and set a 15-minute maximum. The [entire results area goes blank](audit/filtered.png), including the hint. [Journal grouping](../src/Journal.tsx) hides groups with zero matches, and the empty-library hint checks the unfiltered count. **Acceptance** — keep the user's pin, mark it complete, offer an explicit Study again or Reopen as secondary, and state “No matching tasks” with Clear filters. Verify that clearing the filters restores the original task and order.


## Screen-by-screen review

**Hands-on** means I used the actual Windows app through computer use. **Integration** means Electron ran the production views against disposable data with scripted inputs or fixtures. A demo is labelled even when I operated it by hand. **Source** identifies a rule or conclusion from code. The screenshots use fictional tasks, avatars and profiles.

### Timer, routines and desktop

| View and evidence | What I tried | Judgment and next change |
|---|---|---|
| [First launch](audit/first.jpg) | Hands-on, clean profile | **P2** Start wins instantly. Timer and Study both look selected. The off switch is labelled Desktop pet, yet starting brings it out. Use one selected-tab treatment, call the switch “Show pet while idle” and add one first-run sentence about studying, berries and Garden. Leave size and monitor on the main screen. |
| Single timer and [routine picker](audit/end.jpg) | Hands-on and integration, minute entry, presets, two monitor choices, all four sizes, saved selection, edit, duplicate and delete | **P1** End and Reset have similar visual weight to Start even at rest. Clarify consequences as above. **P2** The chosen routine hides its phase list until start or Edit. Show the plan total and a short phase preview before launch. |
| [Routine editor](audit/editor.png) | Hands-on creation and keyboard changes, integration add, move both directions, remove, save, cancel and confirm deletion | **P2** An added phase defaults to another Focus. The tiny arrows and × look interchangeable at speed. At 200% the upper row was partly scrolled away. Keep the active row fully visible and identify the position and action on focus. |
| [Recovery](audit/recovery.png) | Integration, seeded paused work, Resume and separate Discard test | **P2** Remaining time and Resume are clear. Discard describes the library but leaves studied time ambiguous. Mention which effort is retained and which rewards are forfeited. |
| [Desktop hover](audit/interaction-hover.png) and [quick menu](audit/quick.jpg) | Hands-on idle hover, left click, right click and Open PokéFocus. Integration hover, interrupted drag, pause, resume, restart, Keep studying, Visit garden and Hide companion | **P2** The external pet is distinct and the menu has the clearest consequence text. The small hand cursor covers the face at rest. A first-use right-click hint in Interactions would make the menu discoverable. Keep bubbles passive. |
| [Accelerated completion](audit/complete.jpg) | Hands-on four phases, laboratory | **P2** Current and total countdowns stayed legible. “Lap”, “phase”, “timer” and “session” change across surfaces. Use phase for one segment, session for the whole plan and lap only for the character's movement. |

#### Forty seconds on the actual desktop

| Preparation | Focus | Review | Break |
|---|---|---|---|
| ![Preparation, phase 1](audit/prep.jpg) | ![Focus, phase 2](audit/focus.jpg) | ![Review, phase 3](audit/review.jpg) | ![Break, phase 4](audit/break.jpg) |

The manual 40-second Routine test showed 40, 29, 17 and 6 seconds left at the sampled points. The clock read zero by the capture about 41 seconds after start. The corresponding automated check sampled all four edges in each phase and one final return. These screenshots bound the transition times. They cannot establish sub-frame timer accuracy.

### Journal and statistics

| View and evidence | What I tried | Judgment and next change |
|---|---|---|
| [Today](audit/journal.jpg) | Hands-on quick entry with Enter, pin, menu, edit, Escape, task completion and goals | **P2** Before the first task, quest count, a three-hour target, empty Top 3, six filters/actions and three zero counts compete with Quick add. Lead with the input. Defer filtering until there is something to filter. Explain that goals are editable. |
| Daily goals and [finished work](audit/today-done.jpg) | Hands-on at 5 seconds and 1 minute 5 seconds, integration saved goals | **P2** One of 24 blocks lights immediately for either value against 3 hours. The first block looks like 7½ minutes. [The visual test uses a strict greater-than threshold while the accessible percentage rounds down](../src/Journal.tsx). Fill a fraction or show the first block after a full interval. Explain zero as a rest day. |
| [Edit task](audit/task-edit.jpg), [repeat and subtasks](audit/series.png) | Hands-on long title, integration custom weekdays, subtask check/remove, duplicate, move, archive, restore, delete, reschedule | **P2** A long title opens scrolled to its tail. The UK-style date input and ISO creation stamp disagree visually. Keep the title start in view, use consistent displayed dates and group repeat options next to study date. The independent deadline hint is worth keeping. |
| Subjects | Hands-on empty state and new form. Integration created Chemistry, added the IB list, edited, archived and restored | **P2** A large swatch and icon palette appears before the learner has saved a first subject. Give name and short label first priority. Explain what Add IB starter list adds before inserting it. The archive confirmation is clear. |
| Upcoming, Agenda and [Calendar](audit/planner-small-calendar.png) | Hands-on switching, integration month navigation, week shortcuts, 31-day advance, narrow view and long unbroken task | **P2** The calendar is usable wide. At 436 × 548 the top controls take most of the view, with the selected day's tasks below the grid. Put the day and count beside the month or above the folded list. Avoid relying on the coloured squares alone. |
| [Start Focus](audit/start-task.jpg), active task and [reflection](audit/reflect.jpg) | Hands-on changed the default plan by keyboard and finished the task. Integration linked study, alternate responses, Study again and Skip | **P1** The proposed 30-minute routine for a 25-minute estimate is easy to miss. Label its source and total before Start now. **P2** Made progress is preselected and Skip sits near Save. Explain how each changes task status. |
| Statistics overview, comparison and [weekly report](audit/stats-weekly.png) | Integration empty, populated and large data, ranges, grouping, colours, filters, report periods and export | **P2** The weekly report's landscape and short field notes feel authored. Overview repeats the goal strip and a dashboard of counters even when empty. Lead with time and one next action, then dates and detail. Preserve the report's plain-language text equivalent. |
| Subject breakdown | Integration sorts, one-subject detail and drill-down | **P2** Length, time, estimate and share are densely packed. Give actual and estimated a consistent column alignment. Keep the named subject visible on return from history. |
| [Activity](audit/stats-small-Activity.png) | Integration year, rolling 52 weeks, prior/next year, chosen day and small window | **P2** At narrow width the month grid goes beyond the visible portion. Small green shades and a distant key are hard to compare. Keep the selected date and numeric value beside the grid and signal scroll direction. Preserve the arrow-key behaviour in [charts](../src/StatCharts.tsx). |
| [History](audit/history.jpg), search and detail | Hands-on expanded an interrupted run. Integration search, note save, populated detail and CSV | **P2** This is the best place to reconcile work, yet “No receipt” and “5.299s” read like debugging output. Say “Phase not reached” where appropriate and round display time while retaining precise records. |
| Companion statistics | Integration podium, roster and study time/session toggle | **P3** Podium silhouettes make the section memorable. A new profile has little to rank. Start with time together and the friendship goal until there are multiple partners. |
| Exports and privacy | Integration CSV options, PNG, cancellation and private card | **P2** Opt-in text and note fields are right. The illustrated export lives behind Weekly report. Name CSV and weekly PNG in the entry point so people know which one they will get. |

### Collection, garden and trainer

| View and evidence | What I tried | Judgment and next change |
|---|---|---|
| [Pokédex lock](audit/locked.jpg), favourite, nickname, friendship and partner selection | Hands-on owned and locked details. Integration viewed every entry, set a nickname and heart, exercised all practice choices and friendship levels | **P2** “Hatch a starter first” conflicts with Pikachu's Starter label. Name the three first eggs and the Garden destination. Clarify that the heart and Equipped serve separate purposes. |
| [Incubate](audit/starter.jpg) and [Garden](audit/garden.jpg) | Hands-on selected Charmander, restarted, saw the egg marker again. Integration also chose through Garden | **P1** One tap commits the only slot. The 30-minute cost is visible but the inability to swap is not. Put “One egg at a time · cannot switch until hatch” beside both entry points. Confirm the species before commitment. No need to alter incubation rules. |
| [Hatch and discovery](audit/hatched.jpg) | Hands-on Mew practice reveal and Equip now. Integration all five rarities, progress stops, practice hatch and nickname | **P2** The burst, temporary pause and clear practice label work. “Ready” and the place to hatch are split between screens. Once ready, make the Garden destination actionable from the egg detail. |
| [Feeding](audit/bite.png) and [berry balance](audit/food.png) | Hands-on Feed 5 and size changes in demo. Integration real-clock quest payout and Feed one | **P2** The balance immediately records the bite while the mouth is still moving. Two berries beside 2/5 minutes seems contradictory without the quest explanation. Label quest bonuses on arrival and identify the meter as progress to the next study berry. |
| [Trainer Card](audit/trainer.jpg), Style and export | Hands-on card after study. Integration name, all four avatars, scenes, borders, pins, garden effects, toggles, privacy and four 960 × 600 exports | **P2** The card is attractive, but three plus signs look like clickable empty slots inside a canvas. The real action is in a separate column. Label that action “Fill badge slots” and make the empty marks visually passive. Give the canvas a text summary beyond level and XP. |
| [Quests](audit/quests.jpg) and replacement | Hands-on partial progress. Integration completed two actual daily quests, replaced one in practice and simulated all six | **P2** The one-use replacement rule is below the buttons. Move the available count beside Replace and show the cost before spending the choice. Keep the daily and weekly boundaries explicit. |
| Trophy cabinet, filters and pinning | Integration pin/unpin, all category/status values, empty, long-term and complete states | **P2** Almost there repeats tiles from the full grid. At simulated 200% the 532-pixel-high view had 3,513 more vertical pixels. Anchor the filter and showcase count, compress locked rows and prioritise earned work. Scrolling itself is functional. |
| [Expanded award](audit/expanded.png) and [small award](audit/full.png) | Integration level, multiple levels, badge, six quest awards, expand, collapse and Skip | **P1** The award covers other controls. Expanded at 436 × 548, its contents needed 304 pixels inside 268. The title and Show less were difficult to see together. Reserve a visible dismissal and total while details scroll. |


### Settings and developer surfaces

| View and evidence | What I tried | Judgment and next change |
|---|---|---|
| [Settings and sound](audit/music-off.jpg) | Hands-on Music to 77% with Audio off and Developer mode. Integration soundscapes, Music, SFX, Timer chime, preview, movement, reduced motion and bubble title privacy | **P2** Audio off beside green Play minimised On and live sliders makes silence look broken. Show “Muted · levels saved” and indicate what needs enabling. Keep Music bound to garden ambience. Group privacy with the bubble controls or cross-link them. |
| [Interactions](audit/ghost.jpg) | Hands-on Full, Study and Ghost. Integration all delay and size options plus gesture toggles | **P2** Ghost promises all clicks pass through, immediately followed by “Say hello” instructions to double-click, stroke and drag. The [hint is unconditional outside the demo](../src/TouchPanel.tsx). Only describe available gestures and explain how to re-enable them. |
| [Scene and Décor](audit/ui-climate.png) | Hands-on Garden settings, locked grid and return. Integration time, weather, seasons, particles, ambient life, reduced motion, nine décor choices, day cycle, photo and muted audio | **P2** Autosave and the live preview build confidence. At night the statue, fire and bright lantern compete with the fruit. Keep accessory highlights below character highlights and reduce particles over faces. Align the names Reduce motion and Reduced motion. |
| Test mode and demos | Hands-on developer switch, lab, accelerated sessions, Garden and Collection. Integration planner, statistics, progression, interaction and environment labs | **P2** At normal height the four-phase test crowded the footer out of view. At 150% the lab scrolled an extra 102 pixels. Some demo exits say Back, others Done or Exit demo. Give every practice screen the same persistent exit and visible “No saves” marker. Keep it out of ordinary first use. |
| [Animation viewer and inspector](audit/inspect-pair.png) | Integration Clips, Compare, Pacing and Inspect, all 24 clip options, five durations, three styles, stepping, playback, zoom, baseline and masks | **P3** Excellent inspection depth. Compare means walk/run in one place and baseline/current elsewhere. Use “Walk vs run” and “Before vs current”. Label the empty beginning of a paused route as an entrance. |
| Interaction demo | Integration seven partners, four edges, eight situations, Replay and simulated cursor | **P2** Freezing the route is useful, but the control sits far from the pet. Indicate the active edge and whether the clock or only the movement is frozen. |

## Pixel art and animation

### Companion contact sheets

![Seven companions at native sprite resolution](audit/natural.png)

[Open the same poses at 3×](audit/magnified.png). Rows follow registry order. Columns are idle, run, climb, ceiling, descent, wave, petting and carry. The comparison uses exposure four. **Each name below opens a separate 2× contact sheet** with those actions as rows and individual frames from left to right. Short rows end in empty space. Tiles are 48 × 48, or 64 × 48 with basket, with added gutters for comparison.

I rendered the [production inspector](../src/inspection.ts) into fresh sheets in an isolated folder. For each of 35 actions I iterated the inspector's frame count and compared the raw RGBA bytes within that action. **337 samples per partner, 2,359 total.** This includes 64 garden samples per partner. These are sampled frames, not 2,359 independently authored poses. I visually checked the eight rows per character at small size and selected frames magnified, plus the inspector and live overlay evidence. I did not watch every possible combination of action, surface, mood and movement speed in real time.

| Character | Run / climb / ceiling / descend / carry, distinct frames | Art direction and concrete revision |
|---|---|---|
| [Pikachu](audit/pikachu.png) | 10 / 8 / 10 / 8 / 8 | **P2** Best compression into a long airborne stretch. The tail and cheek remain readable even inverted. Climb and descent sometimes bunch all four paws into a yellow scalloped edge. The wave reads clearly. On carry, short paws touch the rim but the yellow-on-yellow join gets lost. Add a darker under-paw and offset the farther wrist at load transfer. Keep the compact reach. |
| [Squirtle](audit/squirtle.png) | 10 / 8 / 10 / 8 / 8 | **P2** The shell anchors a recognisable walk and the sleepy eyelid is excellent. In the climb, ceiling and especially head-down frames, outlined mitts stack at the same depth. The dark far hand can look like part of the shell. Separate the leading wrist by a pixel, roll the near elbow before the foot changes and let the shell follow. |
| [Charmander](audit/charmander.png) | 10 / 8 / 10 / 8 / 8 | **P2** Flame and cream belly make the run readable. Claws mass into a comb on the wall and ceiling. The far arm partly disappears into the belly line when waving, and the handle nearly meets the chin. Stagger the claw silhouettes, expose a strip of forearm and let the flame trail the change of direction. |
| [Bulbasaur](audit/bulbasaur.png) | 10 / 8 / 10 / 8 / 8 | **P2** The bulb has weight and the blink softens the face. The four short legs merge in compression. Vines describe the wall path well but read as a symmetrical hoop on descent and ceiling. Shift the bulb over each planted pair, delay one vine release and keep a visible gap at the waving foot. |
| [Snivy](audit/snivy.png) | 10 / 8 / 10 / 8 / 8 | **P2** The snout, collar and tail are instantly distinct. The moving feet are tiny below the tall head. The supporting vine can dominate the wall poses, and the small hand blends into the green rim detail. Lean the chest into the plant, show the heel lifting and add a single contrasting wrist edge before the reach. |
| [Popplio](audit/popplio.png) | 10 / 5 / 5 / 5 / 5 | **P2, first animation pass**. The bright nose and ruff carry the expression. Run alternates flippers, but on the wall, roof and descent the flipper often reads as a paddle held across the chest while the bubble moves. Carry looks like sliding. Lead with the near flipper, delay the far one, compress the chest on push-off and let bubbles follow. |
| [Mew](audit/mew.png) | 9 / 5 / 5 / 5 / 5 | **P2, first animation pass**. The long tail loop, ear tips and closed-eye response work. Floating is appropriate. The paired oval feet, raised forearm and tail hold nearly the same relationship through changes of direction. The basket can appear suspended without effort. Bank the shoulders, trail the tail tip and make the near paw or a deliberate levitation cue explain the load. |

**What the numbers mean.** The source cycles above have 10, 8, 10, 8 and 8 exposures. Popplio and Mew have the same repeat order on the ceiling, with adjacent holds at frames 3–4 and 8–9. Both use the same five-image pattern in climb, descent and carry. This repetition is much more obvious than the smaller frame counts in a blink. Pikachu and Squirtle also use two distinct images apiece across eight exposures in grab, hang and look down. A held grip is credible. Add a settling shoulder or eye shift before adding more body movement. Petting repeats the same frame order in six of the seven sets, so vary the response by anatomy before adding effects.

**Contact check.** The [anatomy tests](../tests/anatomy.test.ts) passed connected-body, load-bearing edge, grip, contact mask and clock checks. Mew floats and is deliberately exempt from the planted-edge assertion. I saw crowded outlines and implied joints, no reliably detached desktop paw. A connected silhouette still needs a readable elbow and believable transfer of weight. Check motion at 1× and half speed with the effects hidden. Compare [full-speed](../art/review/full.gif) and [slow playback](../art/review/half.gif).

### Trainer review

![Four trainers at native resolution](../art/trainers/native.png)

[3× lineup](../art/trainers/lineup.png) · [3× celebration](../art/trainers/cheer.png) · [Idle animation](../art/trainers/idle.gif) · [Celebration animation](../art/trainers/celebration.gif)

I regenerated the trainer plates and verified the PNGs matched the checked-in gallery byte for byte. Click each name for the 12 idle and 12 celebration samples. I also reviewed the four fresh fictional card exports. Trainers are card portraits. They have no traversal cycles to grade.

| Trainer | Observed shape, action and priority |
|---|---|
| [Classic Red](../art/trainers/classic-red.png) | **P2** Best action. The toss has a recognisable release and return, planted wide shoes and a readable cap. The palm barely changes shape after release. Open the thumb and dip the wrist on catch. |
| [Valor](../art/trainers/valor.png) | **P2** Asymmetric stance and red jacket are strong. The extended sleeve looks ruler-straight and the ball sits against a squared glove. Introduce a bend at the elbow and a short wrist follow-through while keeping the rear foot planted. |
| [Mystic](../art/trainers/mystic.png) | **P2** White coat tails frame the legs beautifully. The raised glove has evenly spaced, parallel fingers and stays stiff beside the head. Offset two fingertips, rotate the palm away, then settle the coat hem a beat later. |
| [Instinct](../art/trainers/instinct.png) | **P2** Strong yellow hair silhouette. The forearm across the chest merges with the dark jacket and the free fist is a small block. Light the cuff, show the thumb side and rotate the shoulder before the fist rises. |

The [shared facial construction](../src/trainers.ts) makes the closed-eye smile read like the same person in four outfits. Vary lid shape, brow angle and smile timing before adding costume detail. Idle blinks are staggered in 300 ms steps between characters. [Tests](../tests/trainers.test.ts) sampled each at 100 ms through 4.8 s idle and 2 s celebration, with stable shoe pixels and bounded art. The integration check also froze card motion successfully.

### Snorlax, feeding and composition

![Production feeding sequence, five growth sizes and berry studies](../art/garden-review.png)

The fresh sheet matched the existing production review. I checked the [growth thresholds](../src/rewards.ts) against the five rendered forms and selected the sizes in practice. The tilted head, heel pads and little heart are the most emotionally effective work in the app.

| Size | Lifetime eaten | Read at garden scale |
|---|---:|---|
| 1 | 0 | Lots of breathing room. The small head already sits high on the belly. Keep a shoulder shadow on waking. |
| 2 | 5 | The first reward is subtle after five berries. Hold the stretch briefly so it registers before sleep. |
| 3 | 30 | Best balance of belly, feet, basket and partner. Use this as the spacing reference. |
| 4 | 120 | The left heel nears the fence and edge. Keep its outline clear of snow and fence posts. |
| 5 | 360 | Impressive bulk. At maximum décor the right paw approaches the basket rim and left heel runs short of space. Reserve a quiet margin around both. |

**P2** In the reach, the paw and arm become a long, rounded bar. During the bite the hand collapses into the cheek before it settles on the chest. [The renderer](../src/snorlax.ts) has a working elbow, but the near-uniform outline obscures it. Emphasise the bend with a two-tone underside, curl the paw around the berry, pause at the mouth, then release the fingers before the arm falls. Retain the current 3.55-second bite and 1.35-second growth timing for the first comparison. Review clear day, winter and [fully decorated rain](audit/ui-climate.png) at actual size. Never sacrifice the face or berry to a weather effect.


## Technical QA and limits

### What ran

- **Hands-on Windows** — launched the actual bundled Electron app using computer use. The runtime and production bundles were copied under an ignored audit folder so the normal app started with an empty profile. A local wrapper recorded process metrics and renderer messages. I used the panel, keyboard, pet outside the panel and native quick menu, quit and relaunched. The screenshots are app windows or isolated renderer captures. The underlying personal desktop is excluded.
- **Wall clock** — the manually linked one-minute task showed 33 seconds remaining at about 28 seconds, 1 second near 59.4 and zero by 60.8. The earlier interrupted routine and this task reconciled to 1m 5s displayed. A separate full planner test finished in the background without pulling focus. A new two-phase routine ran for two real minutes under integration, entered its second Focus at the expected boundary, earned two daily quests and left 2 study minutes towards the next ordinary berry. Feeding one left one held and one eaten. Level 2 showed 32 XP, then 37 after First bite.
- **Build and regression** — `npm run build` passed. `npm test` passed **135/135** with no skips. All seven Windows scripts passed — `smoke`, `interaction-smoke`, `inspector-smoke`, `planner-smoke`, `statistics-smoke`, `progression-smoke` and `environment-smoke`. The two additional smoke cases `--hidden` and `--restart` each recovered a disposable five-minute plan with two seconds left. The separate `planner-smoke.cjs --full` also passed. The hidden check counted one chime with output muted. The inspector, recovery, isolation, export, drag interruption and four-edge results came from these harnesses.
- **Additional local integration** — exercised task, routine, recovery, quick menu, companion, training, practice, journal, viewer and settings controls. These included the alternate reflection choices, Study again, Skip, history note save, recurring weekdays, the Garden egg picker, hatch skip, duplicate deletion, card styling, all display-size buttons, both listed monitors, filters, lab position and edge jumps. Scripted clicks can operate offscreen controls. They prove handlers run, not that those controls are easy to reach. Some early probes used the wrong selector or queried before a transition. I repeated the affected main paths using the rendered labels and longer waits. No local harness or profile is part of this change.
- **Persistence and isolation** — on relaunch the routine, developer switch, incubation marker, friendship minute and trainer totals remained. Disposable smoke profiles verified the saved planner, garden and roster after exit from demos. Statistics exercised an explicit temporary export destination, opt-in content, cancellation, large and empty histories. Trainer exports used fictional data. [The transaction and backup policy](ARCHITECTURE.md) was reviewed separately. No live save, migration or manual restore was attempted.

### Display, rendering and resource use

| Probe | Result and interpretation |
|---|---|
| Actual Windows desktop | Primary work area 1920 × 1080. Companion separately visible, clickable and non-focusable in the tested scenarios. Quick menu opened on request. Automated tests exercised bubble bounds, Ghost, drag cancellation, transparency, focus and one final hide. No stuck overlay observed. |
| Narrow and resizable | Journal and reports fit horizontally in the tested 436 × 548 views. Agenda and populated reports require long vertical scrolls. A 175-character unbroken test title wrapped in Today and Calendar. The narrow heatmap shows only part of the year. |
| Simulated scale | Electron forced 1.25, 1.5 and 2.0 device scales, checked in the renderer. At 125% home was 436 × 759. At 150% home was 436 × 708 and task detail needed 44 extra vertical pixels. At 200% home was 435 × 528 with 76 pixels of scrolling, Settings 106 and routine 151. Buttons below the fold remain reachable by scrolling. The badge hit test is a separate failure. |
| Renderer and load errors | No recorded renderer warnings/errors, failed loads or renderer exits in the two manually driven launches. A supplementary instrumentation listener triggered Electron's deprecated console callback warning. This came from the local probe. No app crash observed. |
| CPU and memory | 608 one-second Electron process samples over the two launches. In the compact panel without the overlay, median combined CPU was 0.74% over 245 samples. With the overlay, 3.25% over 152. The 41-sample phase run peaked at 4.63%. Median summed working set in those compact groups was 603 and 628 MiB, peak 706 MiB. Shared pages can be counted more than once. Samples include transitions, activity and idle time. **P2** — profile private memory and idle wakeups before optimising. This short run cannot establish a leak or long-term battery cost. |
| Frame pacing | During a 4.5-second 200% test, the panel and overlay each reported 649 animation-frame intervals, median 6.9 ms, 95th percentile 7 ms, none over 50 ms. The busy garden smoke measured 13 render samples, mean about 2.0 ms and peak 2.5 ms. These are callbacks and sampled drawing work, not measurements of presented frames or guaranteed frame rates. Repeated poses remain visible on smooth callbacks. |

**Source-only conclusions** include the different Reset branches, the exact notice aggregation, the condition for the first goal segment, the fixed sprite timing tables and the single-slot incubation rule. See [study controller](../desktop/study.ts), [notices](../desktop/progression.ts), [journal](../src/Journal.tsx), [clips](../src/clips.ts), [collection](../desktop/collection.ts) and [reward accounting](../src/rewards.ts).

**Coverage boundary** — every top-level destination and demo was opened across the hands-on and integration passes. I did not individually exercise every control by physical input. No exhaustive cross-product of date picker choices, filter values, colours, badges, unlock conditions, context menus and settings was run. Native file picker UX, full screen reader use, contrast certification, physical mixed-DPI transfers, display hot-plug, prolonged suspend, games in exclusive fullscreen, long memory soaks and every gesture over an unrelated app remain unverified. I did not wait for a 30-minute egg, a five-minute ordinary harvest, a weekly rollover or lifetime growth. Hatch, accelerated growth and weekly completion used practice states or test fixtures. The real two-minute run earned **quest** berries. Simulated scaling did not change Windows settings.

## Proposed design standards

1. **One obvious next action.** Keep Start or Resume dominant. Use the same pressed edge and marker on every active tab. Reserve red for consequences. A disabled or completed action should not resemble a fresh green invitation. Explain where Back goes before changing the window footprint.
2. **Handheld hierarchy.** Keep the cream paper, dark brown ink, leaf green and amber from the [panel palette](../src/panel.css). Use a framed edge for major regions and a thin rule inside. The repeated bevels, generic metric tiles and identical medal grids feel templated. The postcard, illustrated weekly report and hand-drawn berry row feel specific to PokéFocus. These are visual judgments, not claims about how artwork was generated.
3. **Readable type and space.** Use pixel lettering for the clock, short headings and labels. Keep the rounded reading face for instructions, long titles and forms. Target 16 logical pixels for body text, 14 for secondary text. Align amounts by digit and keep one date style per view. Use a 4-pixel spacing step, 8 between related controls and 16 between groups. Check real 100%, 150% and 200% devices.
4. **Inputs that can be trusted.** Aim for 36–40 logical pixels on frequent actions and at least 28 for secondary controls. Give small icons an accessible name, a visible focus ring and a keyboard path. Never expose an obscured target to clicks or keyboard activation. Keep close and confirmation actions visible during scroll. Preserve focus on the initiating control on return.
5. **Equivalent information.** Pair colour with shape and words. Aim for 4.5 to 1 text contrast and 3 to 1 on meaningful graphical edges as internal design targets. Supply keyboard-readable chart values and a text alternative for the card. Respect reduced motion in celebrations as well as scenery. Avoid sound-only success cues.
6. **Sprite craft.** Judge the silhouette at native size, the common 2× view and an integer enlargement. Test the planted foot, far wrist, overlap against the prop, anticipation, contact and recovery separately. Use held frames for intent. Preserve body-only contact masks and keep cosmetic particles out of input geometry.
7. **Empty, busy and finished states.** Each should explain what happened, what was retained and one available action. Preserve explicit opt-in for personal exports. Keep diagnostics in developer mode. Use the same words for study time, session rewards and quest bonuses wherever they appear.

## Proposed implementation order

| Order | Priority and scope | Release check |
|---|---|---|
| 1 | **P1 · Reward hit testing and compact layout** | Replay the one-minute badge reproduction and the two-minute level-up. No obscured duration, pet, routine or journal control responds. All reward text and dismissal controls are reachable. |
| 2 | **P1 · End, Reset and completion** | Identical consequences in the menu and panel. Stopped time reconciles to History. The student can identify the finished task, next plan and total earned without adding two overlapping totals. |
| 3 | **P1 · Journal and first egg** | Finished pins have a clear secondary action, filters explain zero results and the single-slot commitment is understood before either incubation button. |
| 4 | **P2 · First use, accessibility and navigation** | A fresh user can link a task, predict when the pet appears, find a first egg, explain the berry meter and locate the return path without the guide. Check keyboard, screen reader and physical display changes. |
| 5 | **P2 · Character motion and garden** | Review Popplio and Mew first, then grip contrast, trainer wrists and Snorlax's elbow. Compare 1×, 2× and slow playback against these sheets. Keep anatomy, mask and reward timing tests green. |
| 6 | **P2–P3 · Density, performance and finishing touches** | Retest the compact journal, trophy list, charts, muted audio and viewer labels. Record long-run memory, CPU and presented-frame behaviour on a second machine before committing to optimisation. |

**Review gate** — this is an audit and evidence package. No application fixes, redesign, balance changes or gameplay additions are included. Implementation awaits owner review.
