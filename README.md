# BORIS SNATCHES: Look Up, London!

**Play it: https://k-r-e-b.github.io/uk-phone-snatcher/**

![The rider snatching a phone on a London street at night](screenshots/03-snatch.png)

A satirical arcade game in the browser. You are on a hire bike in central London at night. Everybody else is looking at their phone. You have three and a half minutes.

- Ride through a real 3D London and pluck phones from pavement scrollers, bus stop commuters, crossing zombies, tourists, finance bros and one very live influencer
- Keep the **Yoink Streak** going for up to ×5. Take them at speed for more
- Don't try it on an **Alert Local**: they look up, and they are from Croydon
- Up to five stars of **heat**: PCSOs, police bikes and area cars, each with a siren and a sense of injustice. Break their line of sight, or stop at a cycle dock and be just another Boris bike
- Sell the bag at **Unlocking 4 U** (the green light): 25% extra, one star forgotten, and nobody can seize it
- End up on the front page, with an incident report, a rank and a line to share

It is satire, and it has one piece of advice: look up. Nobody is hurt, and please don't nick phones.

## Controls

| | Keyboard | Phone |
|---|---|---|
| Pedal | `W` or `↑` | you pedal by yourself |
| Steer | `A` `D` or `←` `→` | drag with the left thumb |
| Snatch | `Space` or `E` | the big red button |
| Boost | `Shift` | Boost |
| Brake | `S` or `↓` | Brake |
| Bell | `B` | |
| Pause | `P` or `Esc` | the pause button |
| Music | `M` | on the title and pause screens |

The best score stays in your browser. Sound starts with your first tap or key, and is all made in code. Add `?touch` to the address to try the thumb controls on a computer.

## The original: Boris Bikes

This is a fork of [**Boris Bikes**](https://github.com/terminum-labs/boris-bikes) by [@altantutar](https://github.com/altantutar) and Terminum Labs, a 3D cycling game set in central London, under the MIT licence. The city, the bike, the crowd, the traffic and the light are theirs, and they are wonderful. The whole original game is still here, behind **Original Boris Bikes ride** on the title screen, or at `?classic`: 303 real docking stations, deliveries, a photo album of London, golden bells and a tour of startup offices.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5199. `npm run build` writes the finished site to `dist/`.

## Put it online

It is a static site: install with `npm ci`, build with `npm run build`, publish `dist/`. It needs Node 22.12 or newer. Set `SITE_URL` to the site's full address when building (such as `https://example.com`), so that shared links show the preview picture. To count visits, run your own copy of [`counter/`](counter/README.md) and set `COUNT_URL` to its address (such as `https://counter.example.com/count`); without it nothing is counted.

The build zips the map, the models and the code itself, and the page opens them (`tools/zip.mjs`, `src/net.js`), because not every host zips files on the way out. After adding something that loads at the start, run `node tools/first.mjs` with the dev server going: it refreshes the list of files that are asked for early. `SITE=dist node tools/test.mjs keys` tests the built copy.

In the original ride `W` pedals, `Shift` sprints, `A` and `D` steer, `S` brakes and `M` opens the map. The rest is under Keys in its menu.

## Test it

The tests play the real game in headless Chrome.

```bash
node tools/snatch.mjs                          # a run of Boris Snatches, title to end screen
node tools/snatch.mjs --touch                  # the same with thumbs, on a phone's screen
npm run build && SITE=dist node tools/snatch.mjs --classic   # the built game, from a subfolder as on GitHub Pages
node tools/snatch-ui.mjs                       # the screens, at many sizes
node tools/snatch-sound.mjs                    # the sound, measured
```

`tools/snatch.mjs` fails on any console error or lost file. Without a graphics card it takes a few minutes, most of it loading London, and about 6 GB of memory. The original game has its own tests:

```bash
node tools/test.mjs docks 1/2
node tools/test.mjs report
```

`npm run build && node tools/smoke.mjs` only checks that the built game starts. It needs no graphics card, and runs on every pull request with the counter's tests (`.github/workflows/ci.yml`).

Suites: docks, sights, startups, starts, jobs, bells, plaques, photos, models, traffic, keys, buttons, panels, touch, saves, speed, lanes. Large suites can be split in parts, such as `jobs 3/15`. Results are in [docs/TEST-REPORT.md](docs/TEST-REPORT.md). Known fault: buildings stick out in 96 narrow lanes.

## Find your way around

| Folder | What is there |
|---|---|
| `src/` | The game. `main.js` starts it; `models/` holds the London models |
| `src/snatch/` | Boris Snatches: marks, heat, street effects, screens and sound. [docs/SNATCH.md](docs/SNATCH.md) says how they fit |
| `src/film/` | The launch film, shot inside the game (`node tools/film.mjs`) |
| `public/data/` | The packed map, pictures and scans |
| `tools/` | Map building, tests and picture tools |
| `counter/` | The visitor counter, a separate small service. `tools/count.mjs` is its part in the page |
| `docs/` | How each part works. Read [MEMORY.md](docs/MEMORY.md) before adding shapes |

## Credits and licences

Map data, scans and textures come from many authors under open licences. Each is listed in `src/credits/`, `src/credits.js` and `src/facade/shopcredits.js`, and shown in the game under Credits. Keep those credits if you reuse anything here.

| What | Licence |
|---|---|
| Map data in `public/data/` (streets, buildings, ground, horizon and what is placed from them) | Made from © OpenStreetMap contributors and Overture Maps: [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Dock positions: Powered by TfL Open Data |
| Scanned 3D models in `public/data/m/` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) or CC0, as said in `src/credits/<id>.json` |
| Photographs of skies, surfaces and shop windows | CC0, from Poly Haven and ambientCG |
| Everything else, the game's own code included | [MIT](LICENSE) |

Boris Snatches is a parody. It is not connected with Transport for London, Santander, the Metropolitan Police, any phone maker or anybody called Boris.

Pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

Company names in the startup tour belong to their owners, who are not connected with this project.
