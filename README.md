# PokéFocus

A small Windows study timer with a pixel-art Pikachu. One lap around the desktop equals one session.

## Open the app

1. Open the **PokeFocus** folder in Documents → ChatGPT.
2. Double-click **Start PokeFocus.cmd**. If Windows hides file extensions, it may say **Start PokeFocus**.
3. A black window may flash briefly. Look for Pikachu beside a sleeping Snorlax in the meadow.

The app is already set up on this computer and works offline. Keep the launcher in its folder. To put it on the desktop, right-click the launcher and choose **Show more options → Send to → Desktop (create shortcut)**.

## Take a 10-second tour

Choose **Test mode**, then **Start**. Pikachu runs out of the meadow and appears at the lower left of the desktop. Watch him run right, jump, climb, travel hand over hand across the ceiling and descend. At zero he lands, celebrates and runs back into the meadow. Try clicking something behind him. Your click should go straight through.

- Pick **10s**, **30s** or **60s** while stopped. Choosing a time resets the test.
- Drag **Position** to stop at a particular place. Use **Animation** to loop a pose there. **Show state** displays the pose and timer percentage.
- **Resume** continues the lap from that position. **Reset** returns to the start.
- Choose **Normal timer** to leave testing. If a button is dimmed, finish or reset the lap first.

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
| Reset | Restores the full time. A garden start resets to the meadow. An idle desktop start can reset to the bottom left. |
| End | Ends the session and brings Pikachu back to the garden. |
| Desktop pet | During study, shows or hides Pikachu without stopping the clock. Resuming shows him again. |
| Small dash at top right | Minimizes the panel. Click its taskbar icon to bring it back. |
| X at top right | Quits both windows. The next launch starts fresh. |

You can drag the panel by its title. On smaller screens, scroll inside the panel if needed. If you have one screen, the list will have one choice. Windows decides how much space to reserve for the taskbar. An auto-hidden taskbar can temporarily overlap the route when it opens.

## If something seems wrong

- If the panel is missing, double-click the launcher again. It brings the existing panel forward.
- If Pikachu is missing, check **Desktop pet** and **Monitor**, or use **Reset**.
- This is a local prototype. Closing it clears your session and settings. Feeding, growth, sound, saved study history and an installer are future work.
- If you move to a new computer or remove project files, the first setup may need internet and Node.js. If the launcher shows an error, share a screenshot of that window with your developer.

See [the product vision](PROJECT_VISION.md) and [the roadmap](ROADMAP.md) for what comes next.
