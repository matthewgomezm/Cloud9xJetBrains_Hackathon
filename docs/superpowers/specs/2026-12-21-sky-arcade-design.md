# Sky Arcade: design

Status: draft, awaiting approval. Items marked **(proposed)** were filled in by Claude and not yet confirmed.

## Intent
An entry for Category 3 (event mini game) of the Cloud9 x JetBrains "Sky's the Limit" 2026 hackathon. A browser game that fans play at a Cloud9 booth: a menu of quick mini games, each testing a skill that matters to competitive gamers.

The author is a computer engineering student with a robotics background and very little game development experience. Goals, all equal: compete to win, have a portfolio piece, and learn how it is built along the way.

## Goals
- A menu of mini games, in the style of offline "many games in one" apps.
- Two polished games first: Reaction Drill and Aim Trainer.
- A leaderboard, viewable on a second monitor, that works without Wi-Fi and syncs to a shared online board when connected.
- One consistent theme, with each game free to vary within it.
- Runs primarily in the browser, played with keyboard and mouse.
- The author understands the code.

## Non-goals
- More games before these two feel finished.
- Accounts, a custom backend server, or mobile/touch support.
- League of Legends or VALORANT data or knowledge.

## Anti-goals
- A game that needs explaining to a passer-by.
- Scores that are lost on reload or that need the internet.
- Code the author cannot explain.

## Constraints
- Deadline: January 12, 2027, 11:00 am Pacific.
- Reported submission needs: public repo with an open-source license, working demo, description of approach and JetBrains tools used, video of up to 3 minutes. Judging reportedly covers use of JetBrains tools, design, problem solved, originality, and a clear demonstration.
- These come from search summaries. **The official Devpost rules have not been read** (the site refused the fetch). Check them, including eligibility, rules on existing code, and use of Cloud9 branding.
- Original art and sound, or assets whose license allows this use. No Cloud9 or game publisher assets unless the rules allow it.

## Approaches
| Approach | Trade-off |
|---|---|
| **TypeScript + Phaser + WebStorm** (chosen) | Built for 2D browser games, light, quick to iterate. Less of a portfolio name than Unity. |
| Unity + C# + Rider | Strong portfolio skill and also runs in browsers, but heavier than these games need. |
| Godot + C# + Rider | Light and free, but Godot 4 C# projects cannot be exported to the web. |

Chosen by the author for the browser-first goal.

## Stack
TypeScript, Phaser 4, Vite (scaffolded with `npm create @phaserjs/game@latest`), WebStorm, Vitest for scoring and storage logic **(proposed)**, MIT license **(proposed)**.

## Theme: Sky Arcade (proposed)
An arcade in the clouds. One palette, font, button style, and results screen everywhere.

## Screens
```
Title -> Menu -> How to play (one line) -> Game -> Results -> Enter initials -> Menu
```
- Title: a rocket on a launch pad counts down 3-2-1 and climbs through the clouds, then "SKY ARCADE" and a flashing "Tap or press spacebar to play" appear. A press during the launch skips it. If left alone, the background leaves Earth and travels past planets, nebulae, galaxies and comets for as long as nobody presses anything. An idle menu returns here.
- Menu: a tile per game plus today's top score for each.
- Escape returns to the menu. After 30 idle seconds, any screen returns to it **(proposed)**.

## Reaction Drill: "Lightning Strike"
- Lightning strikes from one of four clouds, never the same cloud twice in a row, with a newly drawn bolt each time. Click the bolt or a branch (within 30 px) as fast as you can. A miss does not count, and the clock keeps running, so it tests aim as well as reaction.
- Waits are quick (0.7-1.5 s), medium (1.5-3.2 s) or long (3.2-5.5 s), never the same kind twice in a row.
- The whole sky lights up equally on every strike, so no strike is easier to see.
- 5 rounds. Score is the average reaction time in ms; lower is better.
- Clicking early repeats the round.
- Measure from the frame that draws the strike to the mouse-down event's timestamp. Booth display and mouse affect results, so compare scores only within one setup.

## Aim Trainer: "Storm Drones"
- 30 seconds against a dusk sky. One drone at a time for the first 10 seconds, then two, then three.
- Drones hover, glide, weave or dart, never the same way twice in a row.
- A longer streak makes drones smaller (radius 48 down to 26) and quicker to leave (2.2 s down to 1 s). A miss or an escape ends the streak.
- Every 4th drone is a red racer: 3 times the points, and gone 30% sooner. Electric drones (7 and 18 seconds) are worth double and start Storm Surge when hit. Swarm drones (12.5 and 23.5 seconds) are worth double and start a Swarm.
- Storm Surge lasts 5 seconds: two extra drones at a time, and each hit sends lightning into every other drone on screen. Those earn points but don't change the streak, hits or accuracy.
- A Swarm lasts 5 seconds: up to four extra drones at a time, arriving quickly, and every drone is worth double. At most 7 drones are ever on screen.
- Drones brought by a power-up don't end the streak if they escape.
- Hitting a special drone flashes the screen, tinted to match the drone, at most once every 0.4 seconds. Players discover the special drones by playing: the start screen doesn't list them.
- Special drones follow a fixed schedule, so scores don't depend on luck.
- Each hit is worth 100 times the multiplier, which rises by 1 every 5 hits in a row, up to 4. The total is multiplied by accuracy.
- Results: score, hits, accuracy, best streak, average time per hit.

## Leaderboard
- Every score is saved first in the browser's `localStorage`, so play never waits on the network. Each entry: game, initials (3 characters), score, timestamp.
- Top 10 per game for today, by the computer's local date.
- A separate leaderboard page, opened in a second window of the same browser and dragged to the second monitor. It updates when scores change (`storage` event).
- Staff can export and clear scores from a hidden keyboard shortcut **(proposed)**.
- Local scores are per browser and per address. The booth must always use the same one.

### Online board
- Supabase (hosted Postgres), called directly from the browser with its publishable key. No server of our own.
- Row Level Security: anyone may read and insert; nobody may update or delete. Database checks limit initials and score ranges per game **(proposed)**.
- Scores made offline are queued and uploaded on reconnect, each with a unique id so a retry cannot duplicate it.
- The leaderboard shows Today (this computer) and All-time (online) **(proposed)**. Offline, it shows local scores only.
- Known limit: scores come from the browser, so a determined person can fake them. The range checks only stop nonsense.
- Free Supabase projects pause after a week of low activity. Before and during judging (January 27 to February 3), keep it active or check it every few days.

## Running it
- Everyone, including judges and booth staff, just opens a link (static hosting, GitHub Pages **(proposed)**). Nobody sets up a server.
- Offline: the game caches itself in the browser with a service worker. The booth computer opens the link once while online and then works without Wi-Fi. Check this with the network off before submitting.

## Build order
Each step ends playable.
1. Project setup, menu, and placeholder theme.
2. Lightning Strike with results screen.
3. Initials and local leaderboard, then the second-screen page.
4. Storm Drones.
4b. Online board: table, security rules, upload queue. Cut this first if time runs short **(proposed)**.
5. Art, sound, idle reset, offline booth check.
6. License, README, hosted build, video.

Aim to finish step 4 by about January 2, leaving time for polish and the video **(proposed)**.

## Working style
The author is learning: introduce one concept per step, explain it, and let the author write or modify parts of each game. Keep a short log of how WebStorm and AI tools were used, for the submission and the AI workflow bonus.

## Left to the builder
File layout, exact difficulty numbers, art and sound production, hosting provider.
