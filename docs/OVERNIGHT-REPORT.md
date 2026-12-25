# Overnight report: BORIS SNATCHES: Look Up, London!

The game is playable from title to end screen, on a keyboard and with thumbs. Everything is committed on `main`. Nothing was pushed, and no GitHub settings were touched.

**Before you share it, play it once on a real phone, with the sound on.** Those are the two things that could not be checked here.

## Deploy

```bash
npm ci
SITE_URL=https://k-r-e-b.github.io/uk-phone-snatcher npm run build
```

Publish `dist/`. The tests play the built copy from `/uk-phone-snatcher/`, the same subpath as GitHub Pages. `SITE_URL` is only needed for the picture in link previews.

## What was built

- **One press and you are riding** in Soho, near Oxford Circus, at night, with marks ahead at once. The original ride is one small link on the title screen, or `?classic`
- **The snatch.** A sign over the mark's head, a glowing screen, a green ring and the arm's reach on the road. The rider's hand drifts out when a phone is in reach. Then a short freeze, the arm, the phone in the air with a lock screen you can read, sparks, shake, the price and a shout
- **People worth robbing.** Seven kinds, from pavement scrollers to a live influencer, each with their own phones, thoughts and complaints. The Alert Local looks up and dodges. Children, parents and old people are never marks
- **The law.** Five stars of heat, CCTV flashes, PCSOs, police bikes and area cars with a two-tone siren. Lose them by breaking their view, or by stopping at a cycle dock. Being nicked ends the run and costs half the unsold bag
- **Money.** A Yoink Streak up to ×5, a bonus for speed, and Unlocking 4 U, which buys the bag for 25% more and takes a star off
- **The end screen.** A newspaper front page, an incident report, one of nine ranks, Replay, and a line to copy and share. The best score is kept in the browser
- **Touch.** Steering under the left thumb; Snatch, Boost and Brake under the right; upright and on its side. Lower graphics on phones
- **Sound.** All of it is made in code, and none of it starts before the first tap or key

## How the new parts fit

It is all in `src/snatch/`, about 1,000 lines. `docs/SNATCH.md` has the details and the balance rules.

| File | Job |
|---|---|
| `index.js` | The run: clock, score, streak, screens. The only part `main.js` talks to |
| `marks.js` | Who can be snatched, who is in reach, how they react. Uses the original crowd |
| `heat.js` | Stars, CCTV, police: when they come, how they chase, how you lose them |
| `fx.js` | Everything drawn in the street |
| `loot.js`, `copy.js` | Phones, prices and all the jokes |
| `ui.js`, `snatch.css` | HUD, title, pause, end screen, touch controls |
| `sound.js` | Effects, siren, voices and music |

## Original files changed

- **Game:** `src/main.js`, `people.js`, `people/pose.js`, `hero.js`, `hero/acts.js`, `hero/skin.js`, `feel.js`, `ui.js`, `style.css`, `textures.js`, `lean.js`, `first.js`
- **Page and words:** `index.html`, `public/share.jpg`, `README.md`, `src/credits.js` (the fork and a parody note added, every licence kept)
- **Tools:** `tools/first.mjs`, `game.mjs`, `hold.mjs`

Two of these changes are worth knowing about:

- The original's built site **turned phones away** with a "best on a laptop" page. Phones now load the game. The page is only shown if the last load never finished
- The "hosted by Terminum" badge is no longer shown, because this copy is not hosted by them. They are still credited in the game and the README

## Test results

All run on the final code.

| Test | Result |
|---|---|
| `npm run build` | passes |
| `node tools/smoke.mjs` | the built game starts |
| `SITE=dist node tools/snatch.mjs --classic` | 26 of 26, no console errors |
| `SITE=dist node tools/snatch.mjs --touch` | 23 of 23, no console errors |
| `SITE=http://localhost:5199/ node tools/snatch.mjs` (dev server) | 22 of 22, no console errors |
| `node tools/snatch.mjs` (source) | 22 of 22, no console errors |
| `node tools/snatch-ui.mjs` (every screen, five sizes, fingers) | 102 of 102 |
| `node tools/test.mjs keys` and `panels` (the original's own suites) | **did not finish here** |

`snatch.mjs` plays a whole run: title, ride, steer, a real snatch, pause, heat and police, selling the bag, busted, end screen, share text, best score, replay, time running out.

The original's suites are made for a computer with a graphics card. On this one, `keys` was stopped after 15 minutes without a result, and `panels` was not run to the end. A shorter check of the original ride in the built copy passed: pedal, steer both ways, brake, no marks in the crowd, clean console. Please run the two suites on a normal computer. On a slow one, `WAIT=300000` gives them longer to load.

The only console message is `KHR_parallel_shader_compile extension not supported`. It comes from drawing without a graphics card, and is harmless.

## Known issues

1. **Not tried on a real phone, or in Safari or Firefox.** Only headless Chrome was available. The original authors say the city needs more memory than phones have, so an older phone may fail to load it. If one does, it gets a page that says so, with a Try again button
2. **Frame rate is not measured.** This computer has no graphics card, so smoothness is a guess, on phones above all
3. **Nobody has listened to the sound.** Its levels and timing are tested, not its taste
4. **The balance was set with a robot player.** It rides recklessly, and is often nicked within a minute. A person may find the game easier or harder
5. **Some streets are thin.** Usually 4 to 10 marks are in view, but a quiet corner can have fewer
6. **Google Fonts** are loaded from Google, as in the original
7. **Your call on taste:** the title has a double meaning, and "Boris" is a public figure's name as well as the bike's nickname. Real phone brands are named too

## Pictures

| File | Shows | Legibility | Humour | London | Juice |
|---|---|---|---|---|---|
| `screenshots/01-title.png` | Title | 9 | 8 | 9 | 7 |
| `screenshots/02-gameplay.png` | A tourist in reach | 7 | 7 | 9 | 6 |
| `screenshots/03-snatch.png` | Mid-snatch | 7 | 7 | 9 | 7 |
| `screenshots/04-busted-or-report.png` | End screen | 8 | 9 | 7 | 7 |
| `screenshots/05-mobile-portrait.png` | 390×844, touch | 7 | 7 | 7 | 6 |
| `screenshots/06-mobile-landscape.png` | 844×390, touch | 7 | 7 | 8 | 6 |

The scores are from the last of five critic rounds, each by a separate agent that wrote none of the code. **Your bar of 8 was not met everywhere**: no picture has 8 or more in all four columns.

After that round 03 was taken again, because the rider's head was hidden, and scored again by itself. The reaching hand was also added, and tips were moved off the pavement. Pictures 02, 05 and 06 were taken before that, so they do not show it.

Still open from the critics:

- The price can cover the victim's face for a moment
- The newspaper would be better with a photo
- The seconds before a snatch could have more going on
