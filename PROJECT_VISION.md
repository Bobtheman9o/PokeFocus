# PokéFocus · Product vision

PokéFocus is a cozy Windows 11 study companion. The reward for concentrating is seeing a familiar creature finish a journey and bring a little more life to a garden. Studying in Chrome, Word, Google Docs or another app remains the main activity.

## Two connected places

The [Trainer Card](art/trainers/README.md) pairs your full-body trainer and equipped Pokémon in a scene you can keep. A glance, a wave or a ball toss brings the trainer to life. Reduced motion keeps the card still.

The chosen companion leaves the sleeping Snorlax in the meadow, completes one desktop lap for each phase and brings home berries after the last lap. Saved routines, interrupted-session recovery, the garden, permanent growth and a seven-entry Pokédex are available now. Users can also invite their companion onto the desktop without a timer.

**The desktop** gives the user a quiet sense of time. A small animated companion traces the inside of one display’s usable perimeter. It starts at the lower left, runs right, jumps to the wall, climbs, swings across the top, descends the left wall, lands and celebrates. Its route represents elapsed time. The pace varies naturally with short rests, blinks and curious looks. Different companions can have their own ways of travelling. Hovering over the pet shows the time without taking typing focus. The visible sprite responds to clicks, petting and dragging. The speech bubble and empty space stay click-through. Ghost restores click-through everywhere. The user controls size, screen, visibility and interaction.

**The garden** is a peaceful patch of pixel-art woodland where Snorlax sleeps, eats berries and gradually grows larger. Each five minutes of completed study earns a berry, with short sessions carrying forward. Growth comes from choosing to feed Snorlax. The first 25-minute timer can produce a visible change, and the final size takes 360 berries. There is no penalty for time away. The [berry shapes](art/berry-reference.png) and [pixel palette](art/berry-pixels.png) guide a mixed basket with a single total. The woodland follows the local clock and calendar with [seasonal light](art/environment-review.png), [offline weather](art/environment.gif) and quiet reactions from the companion. Study permanently unlocks decorations. People can choose their favourite conditions, reduce motion and opt into locally synthesised ambience. The timer and the reward scene remain readable in every season.

## A first discovery

With Pikachu by your side, choose Squirtle, Charmander or Bulbasaur to hatch after 30 productive minutes. The [hatching sequence](art/hatching.gif) celebrates a discovery already saved locally. Friendship belongs to the companion that accompanied each completed study session. Badges commemorate time together. A change of companion never takes away friendship.

The Pokédex contains the seven Pokémon from the supplied artwork. After the first hatch, choose from the two remaining starters, Snivy, Popplio and Mew. Their [pixel animations](art/companions.gif) adapt the six supplied character references. Each has its own details, from Charmander’s flickering flame to Popplio’s flippers. Pikachu now steps behind the berry basket with both paws tucked around its handle.

## The study journal

The compact timer remains the starting point. Study opens a larger journal for choosing today’s priorities and fitting tasks around deadlines. Keep a plain timer one click away. The journal remembers real effort even on days when a student needs to stop early. A completed lap and a completed assignment are separate decisions.

The [Statistics pages](docs/USER_GUIDE.md#study-statistics) let the student revisit a week with their companion. Views of time, goals and habits describe recorded effort. A rest day protects a streak and a missed goal costs nothing. A local report can stay on the device.

## The long-term loop

1. Choose a subject and task, select a companion and choose a timer or saved routine.
2. Study while the companion makes one complete lap per phase. A routine might use 3 minutes of preparation, 17 minutes of focus, 5 minutes of review and a 5-minute break. Phase names, lengths and order belong to the user.
3. At the end of the session, the companion collects a basket of berries, leaves the desktop and appears in the garden carrying the same basket to Snorlax. This handoff is the central reward moment.
4. Feed Snorlax, watch the eating animation and see gradual growth. Collect creatures, incubate eggs through study, choose future companions and decorate the garden.
5. Check progress by subject, task, day or week. Use study statistics, daily and weekly goals and a local history to plan the next session.

## Art direction

Use the supplied [Pikachu portrait](art/pikachu-reference.webp) for the first companion’s yellow silhouette, tipped ears, bright cheeks, cheerful expression and lightning tail. Use the [running reference](art/running-reference.png) for the low side profile, swept ears and rounded haunches. Frame 9 of the [run](art/running-preview.gif) shows this pose as Pikachu lands on a forepaw. The walk and hop share the same profile.

The [Snorlax clearing](art/garden-reference.webp) guides the garden’s palette, scale, dappled grass, flowers, trees and quiet atmosphere.

Aim for the feel of a handheld pixel-art RPG. Pair crisp pixel typography with legible labels, small illustrated scenes, soft cream surfaces, earthy outlines, tactile buttons and pastel greens. Keep the interaction calm. Avoid visual clutter, glass effects, neon gradients and generic dashboard layouts.

## Foundation

Keep the experience local, offline and lightweight. Isolate timekeeping, route geometry, character animation, presentation and storage so new phases and creatures can reuse them. SQLite stores preferences, routines, current progress, session outcomes and the berry ledger locally. Animation playback can be interrupted without changing a reward. Plan Windows packaging with Electron Builder after the prototype is stable. The [roadmap](ROADMAP.md) distinguishes working features from this longer-term design.
