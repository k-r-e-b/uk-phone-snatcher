# Snatch Edition: how the parts fit

Everything new lives in `src/snatch/`. The London underneath (map, crowd, traffic, bike) is the original game.

| File | What it does |
|---|---|
| `index.js` | `Snatch`: the run. Clock, score, streak, screens, camera on the title and end screens. The only part `main.js` talks to |
| `marks.js` | Who can be snatched: roles for people of the crowd, who is distracted, who is in reach, how they react |
| `loot.js` | Archetypes, phones, prices, what victims shout |
| `heat.js` | Wanted stars, CCTV, PCSO, police bikes and car: when they come, how they chase, how you lose them |
| `fx.js` | What is drawn in the street: markers, ring, flying phone, sparks, beams |
| `ui.js`, `snatch.css` | HUD, title, pause, end screen, touch controls. DOM only, knows nothing of three.js |
| `copy.js` | Words: ranks, headlines, the incident report, tips |
| `sound.js` | All new sounds and the music, made in code with Web Audio |

## Contract: UI

```js
const ui = new SnatchUI(root, H);   // root: the page's #ui. Builds its own elements inside one <div class="sn keep">
// H, given by index.js. All may be called at any time:
H.start() H.pause() H.resume() H.title() H.snatch() H.music() -> bool (now on?)
H.hold(name, on)     // 'boost' | 'brake' | 'go'
H.steer(x)           // -1..1, touch steering; 0 when let go
H.menu(tab)          // opens the original panel over everything: 'about' (credits), 'ride' (settings), 'jobs' (original modes)
H.classic()          // the original Boris Bikes ride
ui.screen(name, data)  // 'none' | 'title' {best, runs} | 'ride' | 'pause' {phones, cash, music} | 'end' R
ui.frame(S)          // every frame on 'ride'. Must be cheap: only touch the DOM when a shown value changed
// S = { t, cash, bag, phones, heat 0..5, cool 0..1 (how near the next star is to dropping), seen: bool (police can see you), streak, mult 1..5 (what it multiplies by), streakK 0..1 (time left on it), boost 0..1, bust 0..1 (being nicked), mph,
//       target: null | { name, role, value, alert: bool, inReach: bool }, fence: null | { turn: radians (0 is straight on, right is positive), dist: metres }, hide: bool, rush 0..1 (speed lines at the edges) }
ui.banner(big, small, kind)      // kind: 'good' | 'bad' | 'police' | 'info'. One at a time, new replaces old
ui.loot({ name, value, mult, x, y })   // price popup that rises from screen point x, y
ui.bubble(text, at, ms, tone)    // speech bubble. at() -> [x, y, scale] in CSS pixels, or null when out of sight; asked every frame from ui.frame. tone: 'shout' | 'alert' | 'police' | 'thought'
ui.flash(kind)                   // 'cctv' (white flash and a CCTV frame with a time stamp) | 'busted' (blue and red)
// R, the end of a run = { busted: bool, by: string|null, cash, seized, phones, streak, secs, miles, stars (most heat), cctv, dodged, biggest: {name, value}|null, haul: [{ name, value (of all n), n }], street, quotes: [string], best, isBest: bool }
```

## Contract: sound

```js
const s = new SnatchSound();
s.open(ctx, out)      // the game's AudioContext and the node to play into; called once, after the first tap or key. Everything before it is silently ignored
s.play(name, o)       // 'yoink' {mult}, 'miss', 'dodge', 'cctv', 'star' {n}, 'busted', 'bank', 'horn', 'bell', 'tick', 'go', 'win', 'ui', 'whoosh', 'bump', 'clear', 'hide'
s.oi(o)               // a cartoon voice shouting "OI!" from formants; { pitch, pan, gain }
s.update(dt, { heat, siren 0..1 (nearness of the nearest unit that has one), pan, streak, riding })   // every frame
s.music(on) -> bool
s.volume(v)
```

## Rules worth knowing before changing a number

- **Marks.** `Marks.feed` keeps about six in clear view ahead. It must run after the list has been counted, or it counts nobody and fills the crowd up. Teenagers, old people, mums and dads are never marks (`SPARED`).
- **Heat.** Each theft adds part of a star (`ROLES[role].heat`). For five seconds after a new star more thefts count for less. No police in the first nine seconds. A PCSO runs out of puff every few seconds.
- **Money.** Streaks of 3, 7, 12 and 20 give ×2 to ×5. Over 23 mph a phone is worth a quarter more, and so is a bag sold at Unlocking 4 U. Being nicked costs half of what was not sold.
- **Screens held upright.** `B.away` and `B.wide` (used in `src/feel.js`) move the camera back and open the view; `peek` turns it a little to the mark at the kerb.

## Working on it without a graphics card

Loading takes over a minute, so keep one game open: `node tools/live.mjs serve`, then `node tools/live.mjs run script.js out.png`. Files in `src/snatch/` can be swapped in with `import('/hot/<n>/src/snatch/index.js')`. `tools/snatch-bot.js` plays the game (`BOTS.play(seconds)`), and `BOTS.blind(true)` stops all drawing for long measurements. One such browser needs about 6 GB of memory: one at a time on a 16 GB computer.
