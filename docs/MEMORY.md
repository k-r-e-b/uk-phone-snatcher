# Memory

London's shapes and pictures live on the graphics card. After the first draw the page lets its own copies go (`src/lean.js`), which halves the memory the game holds.

**If you add something, keep to these rules**

- A shape that is rewritten while the game runs (a flag, clock hands, a repainted bike) must say so: `geometry.attributes.position.setUsage(THREE.DynamicDrawUsage)`. Shapes with any such attribute are left alone. Forget it and you get `Cannot read properties of null` on the next change.
- Do not read `attribute.array` of something in the scene after loading. Bounding boxes and spheres are kept.
- A picture made from numbers goes through `drop(texture)`.
- Walls: `streets.side(i)` gives `[x, z, x, z]`; they are stored in one flat list.
- Large pictures and shadow maps should have a smaller size for `phone` (from `lean.js`). Try it on a computer with `?phone`.
- `?keep` and `?film` in the address keep every copy.
- If the browser takes the graphics card away, the page reloads itself. What the rider found is saved.

## Phones

iOS closes a page that takes too much memory, without a word. The whole of London took about 1.9 GB while loading and 1.1 GB on the title screen, so phones and tablets get a smaller London (`src/small.js`):

- **The map** is the West End only: `public/data/lite/`, 7 MB instead of 38, cut out by `node tools/phone.mjs`. Run it again after changing `ground`, `buildings`, `streets`, `layout`, `extras`, `green` or `open.json`. The area is `SMALL` in `src/outline.js`. Past its edge stand plain blocks (`src/skyline.js`). Starts, sights, jobs and offices outside it are left out: test a place with `here(x, z)`. Buildings have new numbers there; `was` gives the ones of the whole map.
- **One thing after another**: nothing is fetched ahead, files are unpacked one at a time, and whatever is finished goes to the graphics card before the next is made (`off()` in `main.js`).
- **Drawn pictures** (`CanvasTexture`) go to the graphics card at once, at most 300 000 dots of them, and their canvas is emptied. The canvases of signs and posters alone were half a gigabyte. So on a phone do not read `texture.image` later. If you draw it again, set `texture.userData.live = true`; if it must stay sharp, `userData.fine = true`. To copy such pictures, do it between `holdPictures()` and `freePictures()`.
- `hand(texture)` does the same for pictures made of numbers, `once(texture)` for those read from a file.
- No smoothing buffers, no shade pass, a sun shadow of 1024, no aerial view beyond the map.

Addresses to try on a computer: `?phone` is what a phone gets; `?lite` is the lightest version. A phone gets the lightest version by itself after a load it did not survive (`tools/hold.mjs`). `?film` and `?bake` always have the whole town.
