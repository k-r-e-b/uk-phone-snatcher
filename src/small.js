// Phones close a page that takes too much memory, so they get a smaller London: the same game in the West End alone (public/data/lite/, cut out by tools/phone.mjs),
// with smaller pictures, loaded one thing after another. Add ?lite to the address to see it on a computer. docs/MEMORY.md has the numbers. Nothing here may need three.js: workers read it too.
import { SMALL, EDGE } from './outline.js';
const has = re => typeof location !== 'undefined' && re.test(location.search);
/** Phones and tablets, and ?lite anywhere. The film and the tools that lay out the city need all of it. */
export const phone = !has(/[?&](film|bake)/) && (has(/[?&](phone|lite)\b/) || typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
/** The lightest of all: asked for with ?lite, or after a load that the phone did not survive (tools/hold.mjs leaves the note). */
export const tiny = phone && (has(/[?&]lite\b/) || (() => { try { return sessionStorage.getItem('lighter') === '1'; } catch { return false; } })());
/** Where the files of the map itself are. */
export const MAP = phone ? './data/lite/' : './data/';
/** Is this place on the map that was loaded? more: metres past the line where the rider is stopped. */
export const here = (x, z, more = 0) => !phone || x > SMALL[0] - more && x < SMALL[2] + more && z > SMALL[1] - more && z < SMALL[3] + more;
export { EDGE };
