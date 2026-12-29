# PokéFocus user guide

[Home](../README.md) · [Timer](#study) · [Study journal](#study-journal) · [Statistics](#study-statistics) · [Routines](#start-a-study-routine) · [Berries](#bring-home-your-first-basket) · [Eggs](#meet-your-first-new-companion) · [Garden settings](#make-the-garden-your-own) · [Recovery](#find-your-saves-or-restore-a-backup)

**Using the Windows ZIP?** Look for the download ending in **Windows-x64.zip** under the release’s **Assets**. Skip the **Source code** links. Right-click the ZIP, select **Extract All**, open **PokeFocus** and double-click **PokeFocus.exe**. Pick a duration and press **Start**. Keep the other files beside the app. You can use it offline.

Go to **Settings → Updates** for **Check for Updates**. Checking contacts GitHub. Automatic checks start off. See [Updating PokéFocus](updating.md) to move to a newer folder without losing progress.

Right-click the sprouting clock near the Windows clock for playback controls. Look under the up arrow if hidden. Double-click to return. You can also use **Settings → Tray menu**. By default X saves and quits. If you choose **Close to the system tray**, X hides the panel and study continues. **Quit PokéFocus** still saves and exits. Minimising to the tray and opening at sign-in have separate switches. All three are off initially. An ordinary sleep notification pauses active study until Resume.

**Using the development launcher?** Only this version has Test mode. For a first visit, tick **Settings → Developer mode**, choose **Done**, then open **Test mode → Garden demo** and choose **Deliver +5**. If you want to start studying now, leave Test mode, set a duration in **Timer** and press **Start**. You can minimise the panel while you work.

## Open the app

These launcher instructions apply to a source checkout.

1. Open the **PokeFocus** folder that contains the launcher. For a fresh checkout, follow the [Windows setup](../README.md#windows-setup) first.
2. Double-click **Start PokeFocus.cmd**. If Windows hides file extensions, it may say **Start PokeFocus**.
3. A black window may flash briefly. Look for your companion beside a sleeping Snorlax in the meadow.

Once setup is complete, the app works offline. If you updated the source, [rebuild it](DEVELOPMENT.md#working-locally) before using the launcher again. Keep the launcher in its folder. To put it on the desktop, right-click the launcher and choose **Show more options → Send to → Desktop (create shortcut)**.

## Settings

Choose **Settings** in the timer title bar. Changes save automatically. Select **Done** or press Escape to return.

- Enable **Audio** to hear the app. **Music** sets the volume of the existing garden soundscape. Choose **Follow garden** or a specific soundscape. **SFX** controls interface taps. **Timer chime** has its own slider and preview. **Play minimised** keeps the soundscape playing in the background.
- Change movement under **Desktop companion**. Pet size and monitor are on the main screen. Open **Interactions** for Ghost mode and gestures, or **Garden** for weather and décor. Reduced motion also quiets companion reactions.
- Tick **Hide task names in the desktop bubble** for privacy.
- In the development build, tick **Developer mode** to show the **Test mode** button beside Show pet while idle. Leave it unticked to hide the demos. Exit Test mode before changing saved settings.

## Study

Click the number beside **Duration** and type 1 to 180 minutes, or use **−** and **+**. The default is 25 minutes. Choose **Pet size** and **Monitor** on the timer screen, then press **Start**.

Set **Settings → Movement** before starting. **Natural** is the default, with short walks, bursts and little distractions like ear twitches and face washing. **Continuous** keeps moving. **Energetic** adds more bursts and small hops. The differences are easiest to see on longer sessions. All three finish one lap at zero.

Want company without a timer? Turn on **Show pet while idle** while stopped. Your companion will hang out on the desktop and occasionally look around. If your pet is already there when you start, the lap starts directly on the desktop.

| Control | What happens |
| --- | --- |
| Pause / Resume | Freezes the timer and companion, then continues where you stopped. |
| Restart phase / Restart timer | Confirm to return to the beginning of this phase or timer. Resume when ready. Earlier phases and study time stay recorded, including time spent before the restart. |
| End | Choose **Keep studying** to cancel. Confirm to keep study time and XP in an interrupted session. No study berries, friendship or incubation progress for ending early. |
| Desktop pet | During study, shows or hides your companion without stopping the clock. Resuming brings your pet back. |
| Small dash at top right | Minimizes the panel. Click its taskbar icon to bring it back. |
| X at top right | Saves and quits unless you chose Close to the system tray. Unsaved editor changes and test laps are temporary. |

You can drag the panel by its title. On smaller screens, scroll inside the panel if needed. If you have one screen, the list will have one choice. Windows decides how much space to reserve for the taskbar. An auto-hidden taskbar can temporarily overlap the route when it opens.

## Trainer Card

Select **Trainer** on the timer. Choose **Style** to enter a name, pick Classic Red, Valor, Mystic or Instinct and change your scenery, frame, card pin or garden effect. Press **Save** for the name. The other controls save automatically. The [trainer gallery](../art/trainers/README.md) shows the idle poses and level-up celebrations. Garden → Customise → Reduced motion holds the trainer still. The PNG always uses the standing pose. Your favourite comes from Pokédex favourites, with study time breaking ties. If you have no favourites, the card uses your most studied friend.

Open **Trophies** to browse the nine categories. **Almost there** shows up to three badges in progress. Filter by category or unlock state. Pin up to three unlocked badges to show on your card. Unpin one to make space. **Earlier study** means the app can verify the achievement but the original date is unknown.

Choose **Export PNG** to save a 960 × 600 image. Tick **Hide name and study stats** first to replace your name with Trainer and hide study time, session count and streak. Check the preview before saving. Your level, XP, badges and companion species stay visible.

### Daily quests and weekly challenges

Open **Quests** to see [both lists](../art/trainer-quests.png). Pick **Replace** on one unfinished daily quest to use the day's free swap. You keep all previous rewards. Objectives refresh by local date and on Mondays. Rewards arrive automatically. **Dismiss** closes the summary and keeps everything you earned. The total already includes earlier awards. Expand the reward list to check individual badges and quest bonuses.

Open the **Daily quests** summary in **Study → Today** for a quick check. To hide it or mute quest notifications, choose **Trainer → Style**. Rest days protect the streak. [See XP amounts and the level table](PROGRESSION.md).

### Try progression without using your save

Enable **Settings → Developer mode → Done**, then **Test mode → Progression demo**. Try **New**, **Long term** or **All badges**. Adjust the demo date, try a level-up, unlock a badge or complete quests. Use **Exit demo** to discard the example and **Normal timer** to leave Test mode. Any PNG you explicitly export stays in its chosen folder.

## Study journal

Select **Study** beside Pokédex to open the resizable journal. Drag its edges to change the size. Scroll inside a page or a long form. **← Timer** restores the compact panel. A running timer continues while you look around.

**Try it safely** with **Test mode → Study planner demo**. Add a task, rearrange the stars and run a 10-second lap. Open **Reflect** when the lap finishes. **Exit demo** discards every practice change. **Normal timer** restores the idle pet setting you had before Test mode.

![Example study day with three hand-picked priorities](../art/planner-today.png)

### Start with one task

1. On **Today**, type a title and press **Enter**. Quick entry schedules it for today with a 25-minute estimate. Use **Details** to fill in more, or click a title later. Clear the study date for an unscheduled task. Clear the estimate if you prefer.
2. Select ☆ to pin a task for today. Use the arrows to reorder your three choices. Unpin with ★. A new day starts with its own list. Pinning does not move study dates.
3. Choose **Start Focus → Start now**. Adjust the routine, timer duration or companion before starting. Task routine takes priority, followed by subject preference, then the active routine or timer. A subject companion applies to that session only. Choose **Start Focus** on a subject for general revision. Ordinary timers still work on their own.
4. Hover over your companion for the countdown, subject and task. For privacy, open Settings on the timer and select **Hide task names in the desktop bubble**. Subject and time stay visible. Ghost mode keeps the entire desktop click-through and hides hover information.

![Task-linked focus timer](../art/planner-hover.png)

### Make a plan

- **Subjects** lets you add your own or choose **Add IB starter list**. Set names, colours, icons, level and preferences. Use arrows to reorder. Archiving hides a subject from new choices while preserving its tasks and time. **Archived subjects** lets you restore it.
- **Today** shows studied time, remaining scheduled work and completed tasks. Rows show studied time first and estimate second. Use **Edit goals** to set each weekday. Zero means rest. Defaults are two hours on weekdays and three at weekends. **Reschedule** lets you choose which items to move if the remaining work would take you over your goal.
- Use the filters below the Top 3 or choose **All tasks** to include future and archived work. Use **•••** for duplicates, manual ordering, rescheduling, archive, restore and deletion. Deletion requires confirmation and leaves the time record intact.
- **Upcoming** shows a 31-day agenda from the selected date, or a monthly calendar. Choose a day and add work directly. A square marks a study day, a diamond marks a deadline and a tick marks completed work. Click the day for details when events overlap. Drag an open task from the day list onto a calendar date, or edit **Study on**. **Due date** and optional **Due time** stay independent. Without a time, a deadline becomes overdue the next local day.
- **Repeat** uses the first study date as the original task. Daily, weekday, weekly or custom repeats get separate checkboxes, subtasks and totals. Edit the original to change untouched future tasks. Editing a later occurrence only changes that copy. Archive the original to stop untouched future repeats. The journal prepares at least six weeks ahead and expands when browsing upcoming dates, up to about two years ahead.

[Task editor](../art/planner-editor.png) · [Subjects](../art/planner-subjects.png) · [Calendar](../art/planner-calendar.png)

### Finish or come back later

After a task session, **Reflect** waits inside the app until the delivery has finished. Select an outcome, optionally write a short note and save, dismiss or start another session. Closing the dialogue leaves it available. **Finished the task** ticks it off. Your pin stays in place. Choose **Study again** to review finished work or untick the task to reopen it. Use **Clear filters** to see tasks hidden by your current filters. Passing an estimate never marks it finished.

![Optional session reflection](../art/planner-reflection.png)

The journal keeps preparation, focus, review and ordinary timer time, including interrupted attempts. Pauses, breaks, time while the app was closed and demos are excluded. Ending a 25-minute timer after 15 minutes keeps those 15 minutes. Restarting a phase keeps the effort before the restart and adds the new time you actually study. Only a completed eligible session earns a study harvest, once per session. A completed task with recorded study time can count towards a badge or quest.

Task and subject identities are fixed at the start of each session. If you rename, move or archive a task during a lap, the original subject keeps that lap’s credit. Today uses local midnight. Detailed time tracking begins with this upgrade. Older runs and existing progress are preserved. Your titles, notes, goals and time records live in the same [local save and backups](#find-your-saves-or-restore-a-backup).

## Study statistics

Open **Study → Statistics**. To explore a populated journal first, use **Test mode → Statistics demo**. Switch between Empty, First week, One month, One year and Large. These examples live in memory. Exit the demo and select **Normal timer** to return to your own study.

![Study totals and an interactive chart using fictional sessions](../art/stats-overview.png)

Choose a date range and use the arrows to move through time. Weeks begin on Monday. **Compare** matches the part of the current period that has elapsed. For example, on Wednesday at 15:00 the previous week ends at Wednesday 15:00 for this comparison. With no previous activity, the app leaves out the percentage. **Filters** carries a subject, task, routine, companion or outcome across pages. Choose **Clear** to remove those filters.

| Page | Try this |
| --- | --- |
| Overview | Switch Day, Week or Month. Colour by Phases, Subjects or Total. Hover or focus for exact times. Select a bar to see its sessions. |
| [Subjects](../art/stats-subjects.png) | Sort the rows, then open a [timeline and task list](../art/stats-breakdown.png). Shares use the current selection. The task list shows full task times, including other dates. For longer lists use the task filter. |
| [Activity](../art/stats-activity.png) | Switch between a calendar year and the latest 364 days. Use Tab to reach each grid and arrows to move. Select a date with Enter for its subjects and history. The lower grid follows the selected date range. Scroll sideways on narrow screens. |
| [History](../art/stats-history.png) | Search by task, subject or routine. Expand a row to compare planned phases, saved timer position, effort including retries and actual rewards. Edit the note for an answered reflection and choose **Save note**. Use **Older** for the next 20 sessions. |
| [Companions](../art/stats-companions.png) | Rank the podium by tracked time or completed sessions. Select a friend for history. Scroll below for lifetime friendship, eggs, berries and Snorlax’s growth dates. |

### Reading your totals

Preparation, focus and review count. Breaks, pauses and time spent with the app closed do not. Stopping a 25-minute timer after 15 minutes records 15 minutes as interrupted. Restarting a phase preserves work from both attempts. Only completed eligible sessions earn friendship and study berries.

Time belongs to the day and hour when you worked. A session crossing midnight can appear on both days. Expand it to see the full duration and the time inside your selection. History groups by start date. Completions, interruptions and rewards count once on the end date. A crash can lose time after the last saved checkpoint.

The lightest green starts with any positive time. Deeper greens start at 30, 60, 120 and 180 minutes. Gold marks a reached goal within your selection. A dot marks rest, a dashed outline marks the future and stripes show dates before known tracking. Older sessions keep their saved receipts. Missing effort, goals and growth dates stay unknown.

Session averages use sessions with positive recorded time in your selection. Typical duration is the median. Daily average includes zero days from the start of known tracking. Estimate comparisons use completed tasks that have both an estimate and tracked time. Patterns describe how you spent time and say nothing about grades.

### Goals and streaks

Choose **Overview → Edit goals**. Daily values are minutes. Zero schedules a rest day. Leave the weekly field empty to add all seven daily targets. Five two-hour weekdays and two three-hour weekend days make **16 hours**. Enter a weekly total in minutes to override this. Changes take effect today.

An active day takes at least five productive minutes. The study streak counts qualifying days and the goal streak counts days you reached a recorded goal. A scheduled rest day holds both streaks without advancing them. Today has until midnight. Missing a goal never takes berries or friendship away. The progress meters and streaks always use the whole journal.

### Weekly reports and private exports

Open **Overview → Weekly report** for the week containing the selected final date. Use **Earlier** and **Later** to browse. [The recap](../art/stats-weekly.png) illustrates your results with the currently equipped companion and garden. Field notes appear when there is enough evidence.

Choose **Export CSV** for a CSV of sessions, daily totals or subjects. For the illustrated PNG, open the weekly report first. CSV durations in milliseconds keep the original precision. The session file includes every matching page. Task titles and private reflection notes each need a separate tick. Subject names, routine names, dates and outcomes can still identify your work. Review files before sharing.

The Windows dialog lets you choose where to save or cancel. Pick a local folder outside cloud sync and the project for private exports. PokéFocus has no statistics upload or account. A folder synchronised by Windows or another app may copy your files.

## Say hello

Turn on **Show pet while idle** or start a session. Hover over the visible companion for about a fifth of a second. Follow the speech bubble with your pointer to keep reading while the pet moves on. You can click through the bubble into your work. An idle companion shows its name and friendship level.

| Gesture | Result in Full mode |
| --- | --- |
| Click or double-click | A greeting or a companion-specific flourish. Several rapid taps get a puzzled look, then a short sulk. |
| Stroke across the head and back a few times | Happy eyes and little hearts. No button needed. |
| Hold and drag, then release | Pick up your companion. It returns to the current point on its lap. The clock keeps running. |
| Right-click | Check time, pause or resume, restart, open the panel, visit the garden, hide the pet or end an active session. Click outside or press Escape in the menu to dismiss it. |

Restart and End ask for confirmation. The journal keeps time already studied. Restart waits for **Resume**. **Next** shows the next phase. It cannot skip study. Gestures never add or subtract berries, productive time, egg progress or friendship. Let the companion finish landing, hatching or carrying its basket before interacting again.

Use **Settings → Interactions** to choose **Full**, **Study** for quiet reactions and controls, or **Ghost** for complete click-through. Here you can adjust the hover delay, bubble size, effects, awareness, petting and dragging. Garden reduced motion also quiets the desktop and disables dragging.

For practice, pick **Test mode → Interaction demo** with the lap stopped. Pick a portrait, edge and timer state. **Freeze route** holds the position while the sample clock continues. Uncheck it to travel. Choose **Done** to return. Changes to interaction preferences in Test mode last only until you leave testing.

## Start a study routine

1. Choose **Routines** at the top. Pick **Study Session** in the Routine menu, then press **Start** once.
2. Minimize the panel and study. Your companion takes 3 minutes for Preparation, 17 for Focus, 5 for Review and 5 for Break. At minutes 3, 20 and 25 the next lap starts automatically. At minute 30 your companion celebrates and returns to Snorlax.
3. The big clock and progress bar show the current lap. The line above them shows what's next and how much time is left in the entire routine. **Run again** repeats the routine.

Choose **Timer** for a single countdown. The first launch starts on 25 minutes. The app remembers your last selection. [Preview the timer](../art/control-panel.png) or [see the routine screen](../art/routines.png).

### Make it yours

Choose **+ New**, **Edit** or **Duplicate** while stopped. Give the routine a name. Each phase has a type, an editable name and a whole number of minutes from 1 to 180. Use the arrows to change the order, **×** to remove a phase and **+ Add phase** for another. Repeated types are fine. Scroll through the list on a short screen. Keep at least one phase.

Check the total and press **Save**. **Cancel** or **Esc** drops unsaved edits. You can also use Tab to move between controls and Enter to activate buttons. **Delete** asks for confirmation. Deleting the starter routine is permanent. You can create a fresh one with **+ New**.

## Bring home your first basket

1. Pick **Timer**, set **25 min** and choose **Start**. Finish the countdown to earn five berries. Your companion celebrates, scoops up a basket and carries it to the clearing. You can minimize the panel or hide the desktop pet and still earn the full amount.
2. Select **Visit garden** or **Garden**. Choose **Feed one** or click the basket to give Snorlax one berry. The second button shows how many berries you can give together, up to five. You can also save them for later.
3. Give Snorlax five berries to see the first stretch and size change. The five sizes start at **0, 5, 30, 120 and 360** berries eaten. Snorlax never shrinks and keeps enjoying berries after reaching full size.

The little portraits show the next handful. All seven colors share one count. The garden works during a run too. Check the phase and time below the clearing, then select that clock or the original tab to go back.

### How short sessions count

Each five study minutes earns a berry. A completed three-minute timer leaves **3 / 5 min** in the garden. Complete another two minutes for the berry, even after restarting the app. A 17-minute timer gives three berries and saves two minutes.

Routine harvests pay once at the very end. Preparation, Focus and Review count, regardless of their names. Breaks, pauses and repeated attempts add no time to this harvest. Finish the starter routine for five berries. Ending early or discarding skips the regular harvest. You keep the XP for recorded effort, including time on earlier attempts. Quest bonuses go directly into the basket. Older completed sessions stay in your history.

If you miss the arrival, look for the delivery message in the preview. The garden can replay a delivery without adding the berries again. Feeding is saved as soon as the bite begins. If your timer finishes mid-bite, the reward is saved right away and your companion waits for Snorlax to finish.

### Try the animations now

Open **Test mode → Garden demo** with the test timer stopped. Select any of the seven companions at the top right. Try **Deliver +5**, then **Feed 5**. Pick a size or choose **Grow** for a stretch. Toggle **½ speed** before starting an animation. **Reset** gives you a fresh practice basket. **Exit demo** leaves the demo. These berries, sizes and companion choices are temporary.

[Watch the short loop](../art/garden-preview.gif) or [inspect the pose sheet and berry designs](../art/garden-review.png). The blue strip in the loop stands in for your desktop. You can also see the [Garden demo](../art/garden-demo.png) and [compact layout](../art/garden-compact.png).

## Meet your first new companion

1. Start with **Pikachu**. Open **Garden → First egg** while idle. Choose **Squirtle**, **Charmander** or **Bulbasaur** and press **Incubate**. Check the species and study time before confirming. You have one slot and cannot cancel or swap after confirming. The first choice gets the 30-minute Common egg. You can also choose in **Pokédex**.
2. Finish **30 productive minutes** across one or more sessions. A 25-minute timer and a five-minute timer work well. Each completed run advances the egg, friendship and berries together. Any short minutes count even when the basket has no new berry yet.
3. Check **Garden** for the remaining minutes. When the egg is ready, finish your current session and wait for any delivery or bite to settle. Select **Hatch**. You can skip the animation. If the app closes during the reveal, the discovery will be waiting next time.
4. Give your new friend a nickname if you like. **Equip now** puts your new partner on your desktop laps and in the meadow. **Keep current** leaves your previous companion equipped.
5. In **Pokédex**, choose a portrait, tap the heart to mark a favourite, or enter a nickname and press **Save**. Save a blank nickname to restore the species name. Choosing **Equip next** during study keeps your current companion on that run through its last lap and delivery. The next session uses your new choice.

The [Pokédex](../art/pokedex.png) shows when each companion joined, completed productive sessions and study time together. Friendship reaches levels 1–5 at 0, 2, 5, 10 and 25 hours. Level 3 grants a companion-specific badge. Level 5 earns **Best friends**. Time away never costs progress.

### Choose the next egg

After welcoming your first hatchling, open **Garden → Choose your next egg**. Pick a name and press **Incubate**. You can also select a silhouette in the Pokédex to see the animated companion and start its egg. The nest holds one egg at a time. Your choice stays with you until it hatches. You can keep studying with any companion you already have.

| Companion | Egg | Study time |
| --- | --- | --- |
| Each of the two remaining starters | Uncommon | 1 hour each |
| Snivy | Rare | 3 hours |
| Popplio | Epic | 6 hours |
| Mew | Legendary | 12 hours |

[Compact Pokédex](../art/pokedex-compact.png) · [Watch all seven companions](../art/companions.gif) · [See the desktop poses and basket grips](../art/companions.png) · [Choose an egg](../art/choose-egg.png)

### Try the collection without waiting

With the timer stopped, open **Test mode → Collection demo**. Select a companion, try **Desktop lap**, or choose a friendship level. Select an egg, drag the incubation slider or choose a cracking stage. **Preview hatch** demonstrates the whole reveal from any percentage. **Reset** starts fresh. **Exit demo** returns to the other practice tools.

Choose Squirtle, Charmander or Bulbasaur in the companion menu to preview a specific Uncommon hatch. The name on **Preview hatch** tells you who will appear. Practice progress stays separate from your saves.

[Watch the hatch](../art/hatching.gif) · [See the nest](../art/incubator.png) · [Compact garden](../art/incubator-compact.png) · [View the discovery](../art/discovery.png) · [Explore the demo](../art/collection-demo.png) · [Inspect all five shell designs](../art/collection-review.png)

## Make the garden your own

Open **Garden → Customise**. Changes save automatically. **Back** or **Esc** returns to the garden. You can also open the garden during a session. Some screenshots below show earlier versions of the panel.

- **Scene** lets you set the light, weather and season independently. Set each to **Auto** to follow the local clock, a changing offline forecast and the northern calendar. Spring starts in March, summer in June, autumn in September and winter in December. No location or internet connection is used.
- **Particles** controls falling rain, snow, petals, leaves and small lights. **Ambient life** controls insects, falling petals and leaves, dew and the companions’ extra reactions. **Reduced motion** holds the ambient scene still while keeping study, deliveries, feeding, growth and hatching working. Light and weather still follow your settings.
- **Décor** shows your next milestone. Choose an unlocked item to place it in its own spot in the expanded garden. Select it again to put it away. The unlock is permanent. The timer meadow shares the light, season and weather. The egg reveal has its own clear stage.
- Open [Settings](#settings) from the timer for sound controls. The Sound tab in the Environment demo affects only that preview.

Sunrise starts at 05:00, daytime at 08:00, golden hour at 16:00, sunset at 19:00 and night at 21:00. Palettes blend across the 25 minutes on either side of each change. The offline forecast picks a pattern in two-hour blocks and blends changes over 16 minutes. Reopening the app preserves the forecast. Manual choices take effect immediately.

### Garden unlocks

Completed timers and completed routines count, including earlier saved study. Preparation, Focus and Review count. Breaks, tests and unfinished or discarded runs do not. Placing an item never costs berries.

| Total study | Item | Total study | Item | Total study | Item |
| --- | --- | --- | --- | --- | --- |
| 1 h | Flower patch | 10 h | Mushroom cluster | 40 h | Wooden bench |
| 3 h | Wooden sign | 15 h | Small pond | 60 h | Cherry blossom tree |
| 5 h | Lantern | 25 h | Campfire | 100 h | Golden garden statue |

### Try everything without waiting

Stop the timer and choose **Test mode → Environment demo**. Try **Autumn**, **Sunset** and **Light rain**, or **Winter**, **Sunrise** and **Snow**. Set **Clear** and press **Play 24h in 72s** for a full day. Change companion and Snorlax size, try every decoration and listen to sounds. The preview starts with every item placed and audio off. **Exit demo** discards your preview choices.

Choose **Photo** in the demo to save a clean 198 × 180 PNG with no controls in **PokeFocus → .local → seven → photos**. [Compare all 20 seasonal palettes](../art/environment-review.png) or [watch the animated preview](../art/environment.gif).

## Try it in 40 seconds

Choose **Test mode → Routine test → Start**. Watch four 10-second laps. The timer reaches zero at 40 seconds, then your companion celebrates once and returns to the meadow. The Position slider covers all four laps. Exit testing with **Normal timer** or **Back to routines**. Test laps and previews never count as study or change your saved settings.

### Take a 10-second tour

Choose **Test mode**, then **Start**. Your companion runs out of the meadow and appears at the lower left of the desktop. Watch your companion run right, jump, climb, cross the ceiling in its own style and descend. At zero your companion lands, celebrates and runs back into the meadow. Choose **Pet → Ghost** to test clicking through the companion.

- Pick **10s**, **30s** or **60s** while stopped. Choosing a time resets the test.
- Drag **Position** to stop at a particular place. Use **Animation** to loop a pose there. **Show state** displays the pose and timer percentage.
- **Resume** continues the lap from that position. **Reset** returns to the start.
- If a button is dimmed, finish or end the session first.

## Inspect an animation without recording your desktop

Tick **Settings → Developer mode**, choose **Done**, then open **Test mode → Animation viewer**. The viewer has its own playback controls. It leaves any active test timer running.

- **Clips** enlarges one animation. Choose **Running**, set **0.25×** and try **Prev** or **Next** to pause and step one frame. **Pixel grid** shows the individual pixels. Try **Ceiling grab**, **Looking down** or **Washing** next.
- **Compare** plays the walk and run together. Each has its own frame count. A step advances both by one frame.
- **Pacing** lets you try 3, 5, 17, 25 or 50 minutes in any movement style. The view follows your companion around your selected screen. Use the slider, jump to an edge or choose **Finish** to watch the landing. Try **60×** to find a moment, then **1×** to see how it feels during study. Each step here moves 50 milliseconds.
- **Inspect** lets you choose any companion and animation, even if you have yet to hatch that friend.
- Choose **Exit demo** or press **Esc** to return. You can also [open the full pose sheet](../art/animation-review.png).

### Compare the old and new artwork

In **Inspect**, choose **Squirtle** and **Traversing**. Tick **Compare** and choose **Before** to put the original on the left. The right side shows the new artwork. You can also choose another animation for the left side. Both follow the same fraction of a cycle at the right side's pace. Falling, Sleeping and Garden idle only offer comparisons with another current clip.

Use **Prev** or **Next** to pause and step one frame. **Play** resumes at the selected speed from 0.25× to 2×. Try **1×** zoom for desktop size or **2×**, **3×**, **4×** or **8×** to check details. Scroll inside the preview when it gets larger than the panel.

- **Dark** switches the cream background to navy. **Grid** shows individual pixels above 1×. **Silhouette** hides the internal colours.
- **Contacts** marks pixels touching a stage edge in red. Watch where the feet leave the ground or the paws reach the ceiling.
- **Hit mask** colours the clickable shape teal and dims decorative effects. Basket delivery stays click-through.

To report a pose, share the name, animation and frame shown under it, such as **Squirtle · Traversing · 2/10**. [See this example](../art/review/inspector.png) or [browse the review gallery](../art/review/README.md).

## Resume after closing

After a session, check the review above **Next session**. It shows the original task, study time including earlier attempts, completed phases, study rewards and any announced bonuses for that session. **Done reviewing** clears this temporary panel. History and outstanding reflections remain available in Study after closing the app.

Open the launcher again. If a session was interrupted, **Welcome back!** shows where you stopped. **Resume** continues that lap. **Discard** ends the run and keeps the saved routine. No time passes while PokéFocus is closed or waiting for your choice.

PokéFocus saves on changes, phase transitions and normal quit. During a run it also saves every five seconds. A sudden crash can roll back up to about five seconds under normal conditions. A stalled computer or failed disk write can make that gap longer. If a save warning appears, check free space and folder access and retry the action.

### Find your saves or restore a backup

**Portable beta.** Choose **Settings → About PokéFocus → App data** or enter `%LOCALAPPDATA%\PokeFocus` in Explorer. Backups are under **data → backups**. Quit before copying this folder. To update, quit, extract the newer ZIP elsewhere and open it once on the same account. That first launch refreshes the startup path if enabled. Recreate any desktop shortcut. To remove the app, switch off startup, quit and remove the extracted app folder. Your personal folder remains. For recovery follow [the included instructions](../packaging/README.txt).

**Development launcher.** The paths below apply to the source build.

This review build uses a fresh development profile. The previous profile remains under **.local → data**. Use that folder only with its matching earlier build.

Open **.local → seven → data** in the PokéFocus folder. The **study.sqlite** file holds routines, preferences, interrupted runs, session history, berries, Snorlax’s growth, garden settings, decorations and your collection. This includes nicknames, favourites, equipped companion, friendship, incubation and hatch results. A monitor that is disconnected falls back to the primary display. Test settings are temporary. The app works offline. This project is in a OneDrive folder, so your own Windows sync settings may also apply to these files.

**Your GitHub repository does not back up your progress.** To move your save to another computer, quit normally and keep a private copy of the entire **.local → seven → data** folder. Use the same or a newer app version on the destination. Avoid running two copies against the same synced data.

After changes, quitting normally keeps the latest three verified **save-** copies under **.local → seven → data → backups**. Separate **migration-** copies protect older databases before upgrades. Restoring takes you back to the time of the chosen backup. Anything earned since then remains only in the newer save.

1. Quit PokéFocus and wait for both windows to close.
2. Keep the entire **data** folder by renaming it to an unused name such as **data-old**. Create a new, empty **data** folder beside it.
3. **Copy** your chosen backup from **data-old → backups** into the empty folder. Name the copy **study.sqlite**. Check the extension if Windows hides file types.
4. Open PokéFocus. Check your routines, companion, basket and growth. Keep **data-old** until you are satisfied with the restoration.

If the app cannot read a save, preserve the original folder. For help, describe the warning without posting your database or personal paths.

## If something seems wrong

- If the panel is missing, double-click the launcher again. It brings the existing panel forward.
- If your companion is missing, check **Show pet while idle** or **Desktop pet** and **Monitor**.
- If feeding is dimmed, wait for the delivery or bite to finish and check your berry count.
- If the garden is silent, open **Settings** and check **Audio**, the volume sliders and **Play minimised**. The setting inside the demo only affects that preview.
- A visible history screen and an installer are future work.
- If you move to a new computer or remove project files, the first setup needs internet and Node.js. If the launcher shows an error, share a screenshot of that window with your developer.

See [the product vision](../PROJECT_VISION.md) and [the roadmap](../ROADMAP.md) for what comes next.
