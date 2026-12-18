# Trainer progression

[Home](../README.md) · [Using your Trainer Card](USER_GUIDE.md#trainer-card) · [Save architecture](ARCHITECTURE.md#trainer-progression) · [Balance settings](../src/progression.ts)

## Where XP comes from

| Activity | XP | Other rewards |
| --- | ---: | --- |
| Productive minute | 1 | Ordinary harvests follow their own completion rules |
| Daily quest | 10 | 1 bonus berry |
| Weekly challenge | 40 | 2 bonus berries and a style while any remain locked |
| Bronze, silver, gold or special achievement | 5, 10, 20 or 35 | Permanent badge for the showcase |

Preparation, Focus and Review count. Breaks, paused time, time while the app is closed and Test mode add nothing. The journal adds recorded milliseconds across attempts before rounding down. Two 30-second efforts therefore earn 1 XP. Restarting a phase keeps the time actually spent on the earlier attempt. You never lose XP, levels or trophies for taking time away.

[Watch a first badge unlock](../art/trainer-badge.gif) · [Watch a level-up](../art/trainer-level.gif)

The ordinary harvest still requires a completed timer or routine. Friendship, incubation and study-hour decorations keep their original rules. A bonus berry enters the basket directly. Only feeding counts towards eating and growth badges. A task checkmark alone earns no study XP.

## How long does a level take?

Level 1 starts at zero. For a current level L, set i to L minus one. The next level costs 20 + 6i + floor(0.075 × i²) XP. The table shows total productive time from a fresh card **without any bonuses**. Daily quests, weekly challenges and badges shorten the journey. XP keeps accumulating at level 100.

| Level | Total XP | Study time alone |
| ---: | ---: | ---: |
| 1 | 0 | 0 min |
| 2 | 20 | 20 min |
| 5 | 116 | 1 h 56 min |
| 10 | 407 | 6 h 47 min |
| 20 | 1,555 | 25 h 55 min |
| 25 | 2,450 | 40 h 50 min |
| 50 | 10,865 | 181 h 5 min |
| 75 | 27,578 | 459 h 38 min |
| 100 | 54,931 | 915 h 31 min |

## Choosing objectives

Three daily and three weekly slots are saved locally. Daily periods start at local midnight and weeks begin on Monday. The picker considers available subjects, tasks, pinned work, routine phases, companions and planned minutes. It filters by availability, then chooses a mix of difficulties from distinct objective groups. The first week considers only the remaining study days. The stored target stays fixed through a restart. Changes to a study plan guide future selections.

One unfinished daily quest can be replaced for free each day. Earlier effort in the period can count towards its replacement. A completed objective pays automatically. Days off have optional short objectives, no daily quest alerts and no streak loss. You can ignore a whole week without losing anything you already earned.

## History and privacy

Version 8 recognises existing productive intervals once. It leaves gaps in old activity records alone. Supported older achievements show **Earlier study** instead of a guessed unlock date. Older intervals never pay out as fresh quests. Closing the app during a celebration preserves both the earned rewards and the pending presentation.

The Trainer Card always uses species names. **Hide name and study stats** also replaces the trainer name and suppresses time, sessions and streak. The exported picture still shows XP, level, species, style and badges. No task titles, study notes, screen captures or file paths are part of the card. [See the fictional example](../art/trainer-card.png).
