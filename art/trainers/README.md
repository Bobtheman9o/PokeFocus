# PokéFocus · Trainer gallery

[Project](../../README.md) · [Seven companions](../companions.png) · [Animation review](../review/README.md) · [Art credits](../../docs/ASSETS.md)

![Classic Red, Valor, Mystic and Instinct at three times native resolution](lineup.png)

## From the supplied references

| Red | Team leaders |
| --- | --- |
| [![Cap, backpack, sneakers and ball toss](../references/trainer-red.webp)](../references/trainer-red.png) | [![Three leaders with distinct silhouettes, credited to Metarupx](../references/trainer-team-leaders.webp)](../references/trainer-team-leaders.png) |

Select either reference to open the original PNG. The artwork below uses hand-drawn pixel contours in [the trainer renderer](../../src/trainers.ts).

### Earlier portraits from milestone 5C

![Earlier trainer portraits, preserved only for comparison](previous.png)

### Standing at native size

![Four 96 × 128 sprites](native.png)

## Motion

![Idle gestures](idle.gif)

Red tosses the ball. Valor extends a gloved hand. Mystic raises an open palm as the coat tails move. Instinct checks a wrist device. Each animation has separate blink, shoulder and gesture frames.

![Level-up poses](celebration.gif)

[Open the standing lineup](lineup.png) · [Freeze the celebration](cheer.png) · [Watch a level-up in the app](../trainer-level.gif)

### Individual frames

The first row samples idle poses, including the blink and gesture. The second row follows the first 1.2 seconds of the celebration in 100 ms steps. Select a sheet to view its native pixels.

**Classic Red** · Red cap, orange backpack straps and a catch above the palm

[![Classic Red frames](classic-red.png)](classic-red.png)

**Valor** · Swept red hair, a white athletic jacket and a wide stance

[![Valor frames](valor.png)](valor.png)

**Mystic** · Silver fringe, lined coat tails and blue-trimmed boots

[![Mystic frames](mystic.png)](mystic.png)

**Instinct** · Spiked blond hair, a high collar and a wrist device

[![Instinct frames](instinct.png)](instinct.png)

## Trainer Card exports

These 960 × 600 exports use the fictional Rowan profile with Squirtle equipped. The trainer and partner stand on a shared strip of grass. The frame, scenery, pin and three showcase trophies are independent choices.

| Moonrise | Orchard |
| --- | --- |
| [![Red and Squirtle](card-red.png)](card-red.png) | [![Valor and Squirtle](card-valor.png)](card-valor.png) |
| [![Mystic and Squirtle](card-mystic.png)](card-mystic.png) | [![Instinct and Squirtle](card-instinct.png)](card-instinct.png) |

## In the app

![Choose a trainer and scenery](../trainer-style.png)

Open **Trainer → Style** to choose a design. The card respects reduced motion and exports a still pose. For a practice celebration, enable **Settings → Developer mode**, then open **Test mode → Progression demo → Level up**.

[Rebuild the gallery](../../docs/DEVELOPMENT.md) · [Study and rewards](../../docs/PROGRESSION.md)
