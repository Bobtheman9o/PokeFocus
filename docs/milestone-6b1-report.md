# PokéFocus 6B.1 · Reliability and usability

[Home](../README.md) · [Original 6A audit](design-audit.md) · [Testing guide](DEVELOPMENT.md)

**35 functional and usability findings addressed** across 7 P1 and 28 P2 items. No P0 surfaced. The count consolidates repeated examples in the audit. It separates finished pins from empty filters, separates mixed-priority rows and counts the motion wording separately from the deferred illustration work. A fix here means the behaviour or copy changed and was checked as indicated. It does not imply a usability study or full accessibility certification.

The branch includes the unmerged audit commit `e1ffca9` on top of `dff6790`. The original audit is unchanged. The launcher, v8 schema, seven companions, progression thresholds and harvest rules are unchanged.

## Before and after

| 6A | 6B.1 |
| --- | --- |
| [Badge before input](audit/after.png) · [Hidden plus changes the timer](audit/afterClick.png) | [Same click, retained one-minute result](6b1/afterClick.png) |
| [Crowded expanded notice](audit/expanded.png) | [Six awards with independently scrolling details](6b1/expanded436x548.png) |
| [End immediately resets](audit/end.jpg) | [Keep studying has focus](6b1/keep.png) · [Desktop End](6b1/6b-timer-End.png) · [Restart phase](6b1/6b-routines-Restart.png) |
| [Other routine under Reflect](audit/reflection.jpg) | [Finished task, time, awards and next plan](6b1/rewards.png) |
| [Start Focus on finished pin](audit/today-done.jpg) · [Blank filter](audit/filtered.png) | [Completed pin](6b1/completed.png) · [No matches](6b1/filtered.png) |
| [One-click egg](audit/starter.jpg) | [Pokédex confirmation](6b1/dex.png) · [Garden confirmation](6b1/egg.png) |

These are app-only captures from disposable Windows runs during the milestone. The original task names and dates vary between fixtures.

## P1 checks

| ID | Finding | Change and verification |
| --- | --- | --- |
| 1 | Badge click-through and expanded overflow | Removed fixed positioning and click-through. The notice owns its space and keeps its controls outside the scrollable list. Replayed the input below, checked intersections, expanded with Enter and tabbed to Dismiss. The desktop input mask remains separate. |
| 2 | End and Reset have different consequences | Only active sessions offer End or Restart. The panel and menu share the warning. Keep studying is first. Restart pauses at the start of the current phase or timer within the same session. Earlier effort counts. End records interrupted work. Checked normal and paused sessions, recovery, duplicate and stale commands and both menu paths. |
| 3 | Finished work loses its identity and bonuses look duplicated | A review shows the frozen plan, task, completed phases, retained study time, study XP, harvest and announced bonuses. It stays through reflection until dismissed or replaced. The next plan has its own heading. Awards show a single inclusive XP total and Dismiss. Checked a one-minute task override, paired routine, reopens and repeated reflection. |
| 4 | Completed pins still solicit work | Pins stay in place with a completed label and secondary Study again. Untick to reopen. Confirmed one completed task in Today, [statistics](6b1/stats.png) and [History](6b1/history.png). |
| 5 | No matching tasks looks like a blank library | A separate message and Clear filters preserve list order and selected sort. Tried All tasks, Urgent and 15 minutes, cleared and reopened the same task. |
| 6 | Task start hides the proposed duration | The [study plan](6b1/plan.png) distinguishes the task estimate from the routine source, total and phases. Checked the current routine and a single-timer override. |
| 7 | One click commits the only egg slot | Both routes use one modal with species, study time, one free slot, no cancellation after confirmation and Cancel focused. Cancelled in Pokédex, confirmed in Garden and verified the [saved egg](6b1/incubating.png). The ordinary smoke also confirms Bulbasaur. |

### Replay of the original failure

Before editing, resumed a disposable 60-second timer banked at 58 seconds in the original build. At forced 2.0 scale and **435 × 528** logical pixels the Duration stepper and four size choices accepted input under Off we go. Electron mouse down/up at **(387, 423)** changed one minute to two. The revised test uses a recorded 58-second interval so the XP ledger includes the minute. The same click leaves one minute. No duration or size button intersects the notice. Enter expands six credited rewards, Tab reaches Dismiss and the list scrolls without displacing either button. Closing the summary leaves the credits in place.

## P2 checks

| ID | Area | Change and verification |
| --- | --- | --- |
| 1 | [First launch](6b1/first.png) | One underlined active tab, Show pet while idle, Start behaviour, right-click, task and berry hints. Checked fresh launch and both starting pet states in the test suite. |
| 2 | [Routine preview](6b1/routine.png) | Total and named phases appear before Start. Checked the two-minute pair. |
| 3 | Editor | Add suggests Break after Focus. Focus reveals the row. Move and remove identify the phase and the remove button has a different fill. Created and edited two phases. |
| 4 | Recovery | The prompt explains saved study time, XP and lost session rewards. Checked resumed fixture and discard tests. |
| 5 | Desktop menu | Hover and right-click hints follow interaction mode. Checked the task bubble, passive overlay, drag cancellation and quick controls. |
| 6 | Terminology | Phase for segments, session for the whole, routine for saved plans, lap for movement, study time for logged effort. Reviewed timer, test phases and history. |
| 7 | Today | Quick add leads. Empty profiles get guidance before goals and no filters or empty Top 3. Verified [empty library](6b1/planner-empty.png). |
| 8 | Daily goals | Only full twenty-fourths light up. Rest days show no goal fill. Regression tests cover 5.299 seconds, 65 seconds, a full block, excess and zero target. |
| 9 | Task editor | [Long title starts at the beginning](6b1/edit.png). Local dates and repeat beside study date. Tested [180 characters](6b1/longPlan.png) at narrow sizes. |
| 10 | Subjects | Name and short label precede collapsed colour and icon choices. The starter list explains the ten editable subjects. Checked the subject editor and template tests. |
| 11 | Calendar | Selected date and count above the grid, accessible day labels. Verified [compact calendar](6b1/planner-small-calendar.png). |
| 12 | [Reflection](6b1/reflect.png) | Each choice explains its effect. Only Finished the task completes it. Dismiss saves a note without a status change. Checked Made progress and completion. |
| 13 | Overview | Empty profiles get a next step and fewer counters. Retained Edit goals and weekly reports. Checked empty, sample and populated ranges. |
| 14 | Subjects and history | Aligned paired estimates and actuals. Subject drill-down can restore its original query from History. Checked reports, selected subject heading and return logic. |
| 15 | [Activity](6b1/stats-small-Activity.png) | Date and numeric summary beside the grid, horizontal scroll hint and live keyboard readout. Verified arrow movement by one week and selected day detail. |
| 16 | [History](6b1/history.png) | Whole seconds or under one second for display. Unreached phases, active phases and missing legacy data use different descriptions. Verified saved milliseconds remain precise. |
| 17 | Exports | CSV and weekly PNG labels at entry. Checked PNG dimensions, CSV opt-ins and cancellation through a temporary save destination. |
| 18 | Pokédex | Lock hints name the three first eggs and Garden. Favourite and Equip have separate explanations. Verified locked and owned entries. |
| 19 | Hatch | Current egg links to Garden for progress and hatching. Reviewed the navigation handler and practice hatch. |
| 20 | [Feeding](6b1/garden.png) | The meter names the next study berry. The basket explains direct bonuses and feeding for growth. Checked two bonus berries alongside two study minutes and fed one. |
| 21 | [Trainer Card](6b1/tr-new.png) | Passive slot marks, Fill badge slots and a text alternative for level, XP, trainer, partner and pinned badges. Checked reduced motion and four fictional exports. |
| 22 | [Quests](6b1/tr-quests.png) | Daily Replace shows the single free choice. Checked replacement and date boundaries in progression tests. |
| 23 | [Trophies](6b1/tr-trophies.png) | Sticky filters and pin count, earned first, smaller locked tiles and no duplicated Almost there grid. Checked partial and full demo collections. |
| 24 | [Sound](6b1/ui-preferences.png) | Muted status explains saved levels and the Audio switch. Music, SFX and chime retain their bindings. Checked muted output and settings persistence. |
| 25 | Ghost | Mode-specific instructions omit unavailable gestures and explain re-enabling interaction. Bubble privacy points to Settings. Tested Ghost and hidden titles. |
| 26 | Scene settings | Standardised Reduced motion. Verified still trainer and scenery settings. Lighting remains with 6B.3. |
| 27 | Practice navigation | No saves and Exit demo share the header. Tested returns to Test mode and compact layouts. The regular journal remembers tab scroll and expanded bounds. |
| 28 | [Interaction demo](6b1/interaction-panel.png) | Edge, movement freeze and clock state appear together. The interaction test visited four edges. |

## Windows evidence

- The [new integration entry](../tests/reliability-smoke.ts) used the production Windows panel with synthetic controls and a simulated pointer. On a fresh profile it added and pinned Chemistry · Graph practice, saved Study pair, selected Pikachu, paused, restarted, resumed, read the task bubble and finished both one-minute Focus phases on the wall clock. It reviewed the rewards, saved Finished the task, opened History and statistics, fed Snorlax and chose Charmander.
- Two passes logged 121,629 ms and 121,635 ms respectively, including the restarted attempt. Each used a fresh profile. Two study XP, two badges worth five XP each and two ten-XP quests totalled 32 XP. Reflection and feeding added five XP each. After each [relaunch](6b1/reopened.png) the save still showed 42 XP, one berry held, one eaten, the completed pin and one 30-minute Charmander egg. I used Windows computer control to expand the list, Tab to Dismiss, press Enter, inspect Garden and the pin, open Study again and return with Escape.
- Electron scale overrides reported 1.0, 1.25, 1.5 and 2.0. The respective timer sizes were 436 × 758, 436 × 759, 436 × 708 and 435 × 528. The reward exercise also requested 436 × 548, 436 × 758 and 940 × 690. Windows rounded some dimensions by one or two pixels. The desktop checks used a 1920 × 1080 work area. No system display settings were changed.
- Strict TypeScript and production build passed. **138 automated tests passed**. Windows checks covered smoke, interaction, inspector, planner with a separate full one-minute run, statistics, progression with frame capture, environment and reliability. Hidden and immediate restart used five-minute recovery fixtures with two seconds left. The harnesses use isolated saves. Initial failures exposed missing empty-profile actions and an outdated one-click egg test. Both actions were restored and the test now asserts nothing is committed before confirmation. The environment test also targets the new header exit and verifies that leaving creates no extra photo and closes the audio context.

## Boundaries and next steps

The temporary session review is panel-only. History, unacknowledged rewards and open reflections survive a restart. Muted quest notices stay muted. Older notices without a session identifier still contribute to the total. Narrow screens need vertical scrolling. The hand cursor can still cover a small face. Screen reader usability, formal contrast certification, physical mixed-DPI transfers, display hot-plug and a first-time student study remain unverified. Hatching and growth were exercised through fixtures or practice rather than waiting through a full incubation.

- **6B.2** can begin profiling CPU, private memory, background wake-ups and presentation timing. No resource optimisation was attempted here.
- **6B.3** retains the seven companion pose reviews, especially Popplio and Mew, the four trainer hands and faces, Snorlax’s reach and the busy weather and décor composition. P3 companion ranking and viewer wording remain optional polish.
- **6C** retains installer, packaging, distribution and release checks. Keep the current PR open for review and tag only after integration.
