# Snatch Edition — Research & Design Brief

## 1. The original: Boris Bikes by @altantutar (terminum-labs)
- Launch post (23 Dec 2026): "I used $1K+ of Opus 5.6 tokens so I could ride a boris bike without leaving my flat. I made 250+ agents rebuild central London in less than 24 hours." Live at https://borisbikes.terminum.ai (best on desktop). Inspired by @anmoltukrel's bikearoundnyc.
- Open-sourced 24 Dec 2026: https://github.com/terminum-labs/boris-bikes (MIT code; map data ODbL; scans CC BY/CC0 — keep credits!).
- How he built it (from his thread/replies):
  - "I asked my Claude Code agent to follow what @anmoltukrel did." Ran on a local Mac mini (48/64 GB).
  - 250+ agents rebuilt central London in <24 h from OpenStreetMap/Overture data; 303 real TfL dock positions.
  - "Agents always think their own work is great so I got different ones to check it. They took photos of the models, scored them and fixed the bad ones." -> separate critic agents + screenshot scoring.
  - "I wasn't going to test 303 boris bike docks myself so I built a robot that checks that I can dock the bikes in all of them." -> headless Chrome test suites in tools/test.mjs.
  - "It still looked too much like a game, so I left it running and told it to make everything 10x more realistic. Opus is really good at adding realistic elements such as shadows."
  - Added startup offices (Google, Monzo, Depop, Stripe, Nothing, OpenAI, Anthropic...). Static site hosted on terminum.
  - His agent-shipping advice: separate code-writer and test-writer agents; make the agent actually run the app and show real output; run old vs new on same inputs.
- Tech: Vite 8 + three.js 0.188, plain ES modules in src/, docs/*.md explain each subsystem (read docs/PEOPLE.md, docs/MEMORY.md first). Crowd = instanced MakeHuman people (src/people/*, src/people.js places them on pavements, crossings, bus stops; things.js already has a PHONE prop; pose.js has an `up` param that lowers a phone). Traffic in src/traffic.js, bike physics in bike.js/feel.js/lean.js, audio in src/audio.js + src/sound/*, UI in ui.js/style.css/index.html, game loop/jobs in game.js/jobs.js. Tests: tools/test.mjs (suites incl. keys, touch, buttons), tools/smoke.mjs. Build: npm run build -> dist/ (~61 MB, zipped data).
- Controls today: W pedal, Shift sprint, A/D steer, S brake, M map; there is a 'touch' test suite, so some touch support exists.

## 2. The real-world thing we are satirising
- London's phone-snatching "epidemic": viral clips (e.g. @CrimeLdn-style posts "AN IPHONE. A FEW SECONDS. GONE! WELCOME TO THE PHONE SNATCHING EPIDEMIC IN CENTRAL LONDON") show a rider on an e-bike (often a hire/Lime-style bike, hood/balaclava, puffer jacket) mounting the pavement or kerb and plucking a phone from someone mid-scroll, then vanishing down a side street.
- Typical victims: people at bus stops, people at the kerb waiting at crossings, tourists filming/selfie-ing near landmarks (Oxford St, Soho, Leicester Sq, Westminster), commuters outside tube exits.
- Public response: Met "Look up / keep your phone close" campaigns, tourists and locals angrily tweeting, "Oi!" shouted after the rider.

## 3. Creative direction (Game Director's brief)
Title: **"BORIS SNATCHES: Look Up, London!"** (subtitle: "A Met Police Public Information Game") — a cheeky, self-aware satire. Tone: Benny-Hill/Viz/Private Eye, tabloid headline humour, never graphic or violent. Victims are cartoonish phone-zombies; the real joke is London's phone addiction and the absurdity of it all. The end screen doubles as a satirical PSA ("LOOK UP, LONDON. This game was brought to you by your screen time.").

Core loop (a run is ~3–5 min, instant restart):
1. Ride (keep the existing great London + bike feel).
2. Distracted pedestrians glow: a phone-screen glow + a small floating icon above heads of "snatchable" people. Alert people show a 👀 eye icon.
3. Ride close on the kerb side -> reach arc/ring appears when in range -> press SNATCH (E / Space / big touch button) -> hitstop (60–90 ms), arm-swipe, phone arcs into the backpack, cash-register "YOINK!", loot popup, victim reaction bubble.
4. Each snatch raises HEAT (1–5 stars "Wanted by the Met"). CCTV flashes, PCSO on foot, then police bikes/van with siren chasing. Lose heat by breaking line of sight / riding away fast / laying low in a side street (or docking the bike = "hide in plain sight").
5. Get caught (police reach you or you crash into a bus at heat) -> BUSTED -> run ends. Or finish the timer / "fence" phones at a dodgy phone repair shop ("UNLOCKING 4 U") to bank loot.
6. Combo: chain snatches within N seconds -> x2/x3/x4 "YOINK STREAK!"; crashing resets.

Archetypes (reuse existing crowd bodies + phone prop + poses; tag role in code):
- Bus Stop Commuter — stationary at red TfL shelter, head down. Easy, £ low–mid. "MY TRAIN TICKETS!"
- Zebra Crossing Zombie — walks slowly across the zebra staring at screen. Must be snatched without hitting them. "I WAS ON A STREAK!" (Duolingo)
- Oxford Street Tourist — phone held up high for selfie/video. Highest value, easiest. "MY INSTAGRAM STORY!" 
- Finance/Tech Bro — AirPods, walking along kerb typing on Slack. "MY SLACK!" "I WAS CLOSING A DEAL!" Loot: Work phone (Slack open) +£300.
- Alert Local — glances up periodically (👀 timer). Snatch while looking = dodge + "NOT TODAY, BRUV" + heat spike + combo broken.
- (Bonus) Influencer filming a "London vlog" — live-streams your face: instant +2 heat, huge value.

Loot table examples: iPhone 16 Pro Max +£1,199; Cracked Android +£45; Work Phone (Slack open) +£300; Samsung Fold +£1,799; Nokia 3310 +£3 (indestructible, "RESPECT"); Tourist Camera +£850; Brick of a 2017 iPhone +£60 ("it's got 4% battery").

Reaction bubbles: "OI!", "OI! MY PHONE!", "BRUV!", "BLIMEY!", "NOT THE IPHONE!", "I HADN'T BACKED UP!", "MY SLACK!", "CALL 999!... oh wait", "I'M TWEETING ABOUT THIS", "MY DUOLINGO STREAK!".
HUD/tabloid copy: "YOINK!", "CCTV SPOTTED!", "PCSO IN PURSUIT", "WANTED ★★★", End screen as a Met Police Incident Report / Evening Standard front page ("LYCRA-LESS MENACE STRIKES OXFORD ST — 14 PHONES, £9,412, ZERO REMORSE"), with stats, best streak, title rank ("Oyster Card Amateur" -> "Zone 1 Legend"), REPLAY button and "Share" (copy text).

Audio: Web Audio procedural — bike bell, whoosh + cash-register chime, bus horn, siren (two-tone UK "nee-naw"), stinger; optional UK-garage-ish 2-step loop toggle (M/♪).

Controls: keyboard (WASD/arrows, Shift boost, Space/E snatch, P pause) AND mobile: on-screen left thumb steer (or tilt-free drag), right thumb pedal/boost and a big SNATCH button; landscape & portrait must work; no page scroll/zoom on touch.

Quality bar: zero console errors; title -> playing in 1 tap; 60fps target (fall back to lower quality on mobile); everything readable at phone size; screenshots checked by a separate critic agent.
