# PokéFocus

A small Windows study timer with a pixel-art Pikachu. Use one timer for a single lap or plan a routine with one lap per phase.

## Open the app

1. Open the **PokeFocus** folder in Documents → ChatGPT.
2. Double-click **Start PokeFocus.cmd**. If Windows hides file extensions, it may say **Start PokeFocus**.
3. A black window may flash briefly. Look for Pikachu beside a sleeping Snorlax in the meadow.

The app is already set up on this computer and works offline. Keep the launcher in its folder. To put it on the desktop, right-click the launcher and choose **Show more options → Send to → Desktop (create shortcut)**.

## Start a study routine

1. Choose **Routines** at the top. Pick **Study Session** in the Routine menu, then press **Start** once.
2. Minimize the panel and study. Pikachu takes 3 minutes for Preparation, 17 for Focus, 5 for Review and 5 for Break. At minutes 3, 20 and 25 he starts the next lap automatically. At minute 30 he celebrates and returns to Snorlax.
3. The big clock and progress bar show the current lap. The line above them shows what's next and how much time is left in the entire routine. **Run again** repeats the routine.

Choose **Timer** for a single countdown. The first launch starts on 25 minutes. The app remembers your last selection. [Preview the timer](art/control-panel.png) or [see the routine screen](art/routines.png).

### Make it yours

Choose **+ New**, **Edit** or **Duplicate** while stopped. Give the routine a name. Each phase has a type, an editable name and a whole number of minutes from 1 to 180. Use the arrows to change the order, **×** to remove a phase and **+ Add phase** for another. Repeated types are fine. Scroll through the list on a short screen. Keep at least one phase.

Check the total and press **Save**. **Cancel** or **Esc** drops unsaved edits. You can also use Tab to move between controls and Enter to activate buttons. **Delete** asks for confirmation. Deleting the starter routine is permanent. You can create a fresh one with **+ New**.

## Try it in 40 seconds

Choose **Test mode → Routine test → Start**. Watch four 10-second laps. The timer reaches zero at 40 seconds, then Pikachu celebrates once and returns to the meadow. The Position slider covers all four laps. Exit testing with **Normal timer** or **Back to routines**. Test laps and previews never count as study or change your saved settings.

### Take a 10-second tour

Choose **Test mode**, then **Start**. Pikachu runs out of the meadow and appears at the lower left of the desktop. Watch him run right, jump, climb, travel hand over hand across the ceiling and descend. At zero he lands, celebrates and runs back into the meadow. Try clicking something behind him. Your click should go straight through.

- Pick **10s**, **30s** or **60s** while stopped. Choosing a time resets the test.
- Drag **Position** to stop at a particular place. Use **Animation** to loop a pose there. **Show state** displays the pose and timer percentage.
- **Resume** continues the lap from that position. **Reset** returns to the start.
- If a button is dimmed, finish or end the session first.

## Inspect an animation without recording your desktop

Open **Test mode → Animation viewer**. The viewer has its own playback controls. It leaves any active test timer running.

- **Clips** enlarges one animation. Choose **Running**, set **0.25×** and try **Prev** or **Next** to pause and step one frame. **Pixel grid** shows the individual pixels. Try **Ceiling grab**, **Looking down** or **Washing** next.
- **Compare** plays the walk and run together. Each has its own frame count. A step advances both by one frame.
- **Pacing** lets you try 3, 5, 17, 25 or 50 minutes in any movement style. The view follows Pikachu around your selected screen. Use the slider, jump to an edge or choose **Finish** to watch the landing. Try **60×** to find a moment, then **1×** to see how it feels during study. Each step here moves 50 milliseconds.
- Choose **Back** or press **Esc** to return. You can also [open the full pose sheet](art/animation-review.png).

## Study

Click the number beside **Duration** and type 1 to 180 minutes, or use **−** and **+**. The default is 25 minutes. Choose **Pet size** and **Monitor**, then press **Start**.

Set **Movement** before starting. **Natural** is the default, with short walks, bursts and little distractions like ear twitches and face washing. **Continuous** keeps moving. **Energetic** adds more bursts and small hops. The differences are easiest to see on longer sessions. All three finish one lap at zero.

Want company without a timer? Turn on **Desktop pet** while stopped. Pikachu will hang out on the desktop and occasionally look around. If he's already there when you start, the lap starts directly on the desktop.

| Control | What happens |
| --- | --- |
| Pause / Resume | Freezes the timer and companion, then continues where you stopped. |
| Reset | On a routine, returns the current phase to its beginning and waits for Start. Earlier laps stay completed. On a single timer, restores the full time and lets you change the duration. |
| End | Ends the session and brings Pikachu back to the garden. |
| Desktop pet | During study, shows or hides Pikachu without stopping the clock. Resuming shows him again. |
| Small dash at top right | Minimizes the panel. Click its taskbar icon to bring it back. |
| X at top right | Saves your real session and quits both windows. Unsaved editor changes and test laps are temporary. |

You can drag the panel by its title. On smaller screens, scroll inside the panel if needed. If you have one screen, the list will have one choice. Windows decides how much space to reserve for the taskbar. An auto-hidden taskbar can temporarily overlap the route when it opens.

## Resume after closing

Open the launcher again. If a session was interrupted, **Welcome back!** shows where you stopped. **Resume** continues that lap. **Discard** ends the run and keeps the saved routine. No time passes while PokéFocus is closed or waiting for your choice.

PokéFocus saves on changes, phase transitions and normal quit. During a run it also saves every five seconds. A sudden crash can roll back up to about five seconds under normal conditions. A stalled computer or failed disk write can make that gap longer. If a save warning appears, check free space and folder access and retry the action.

### Find your saves or restore a backup

Open **.local → data** in the PokéFocus folder. The **study.sqlite** file holds routines, preferences, interrupted runs and completed or ended sessions and phases. A monitor that is disconnected falls back to the primary display. Test settings are temporary. The app works offline. This project is in a OneDrive folder, so your own Windows sync settings may also apply to these files.

After changes, quitting normally keeps the latest three verified **save-** copies under **.local → data → backups**. Separate **migration-** copies protect older databases before upgrades. To return to an earlier save, close PokéFocus first. Rename the entire **data** folder to an unused name such as **data-old**, then create a fresh **data** folder. Copy your chosen backup from **data-old → backups** into the new folder and name the copy **study.sqlite**. Reopen PokéFocus. Keep **data-old** until you have checked your routines and progress. Restoring goes back to the time of that backup.

## If something seems wrong

- If the panel is missing, double-click the launcher again. It brings the existing panel forward.
- If Pikachu is missing, check **Desktop pet** and **Monitor**, or use **Reset**.
- Feeding, growth, sound, a visible history screen and an installer are future work.
- If you move to a new computer or remove project files, the first setup may need internet and Node.js. If the launcher shows an error, share a screenshot of that window with your developer.

See [the product vision](PROJECT_VISION.md) and [the roadmap](ROADMAP.md) for what comes next.
