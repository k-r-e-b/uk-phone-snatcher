// The marks: which of the crowd can be robbed, who is looking, who is in reach, and what they do about it.
// People belong to src/people.js. A person who can be snatched carries `p.mark`; everything here hangs off that.
import { hash, clamp, angleTo } from '../data.js';
import { ROLES, phoneOf, pick } from './loot.js';
export const REACH = 3.5, SEE = 26; // metres: an arm (a generous one), and how far ahead a mark is worth pointing out
const HANDS = 22 * 12; // where a held thing is in a person's bones (src/people/crowd.js)

const SPARED = new Set(['teen', 'old_man', 'old_woman', 'mum', 'dad']); // even here there are rules: nobody's nan, nobody's child
export class Marks {
  constructor(o) { this.o = o; this.k = 1; this.P = o.traffic.people; this.next = 0; this.reach = REACH; this.list = []; this.angry = []; this.target = null; }
  rnd() { return hash(this.k++ + this.seed, 4409); }
  /** A new run. seed: any number; the same one gives the same street. */
  reset(seed) { this.seed = seed | 0; this.k = 1; this.next = 0; this.target = null; this.near = false; this.list.length = 0; this.angry.length = 0; this.P.zombies = .4; }
  off() { this.P.zombies = 0; for (const p of this.P.p) p.mark = null; this.target = null; this.list.length = 0; }
  /** Gives somebody a part to play. */
  cast(p, role) {
    const C = p.C.tags || [], r = this.rnd(); role ||= p.how === 'bus' ? 'bus' : C.includes('work') ? (r < .8 ? 'bro' : 'local') : C.includes('tour') ? (r < .5 ? 'tourist' : 'scroller') : r < .17 ? 'local' : 'scroller';
    const phone = phoneOf(role, this.rnd()); p.mark = { role, phone, up: false, t: 0, turn: 1.2 + this.rnd() * 3, seen: 0 }; return p.mark;
  }
  /** Puts somebody at the kerb at a point of a street. Null if there is no room. */
  plant(e, s, sd, role, B, near = 0) {
    const P = this.P, S = this.o.streets, w = P.room(e, s, sd); if (!w || P.p.length > 212) return null; const o = S.at(e, s), h = S.w[e] / 2 + Math.min(.55 + this.rnd() * .75, w * .75), x = o.x - o.dz * h * sd, z = o.z + o.dx * h * sd;
    if (Math.hypot(x - B.x, z - B.z) < near || S.surface(x, z) < 1 || S.resolve({ x, z }, .32) || S.bumpPosts({ x, z }, .3)) return null; for (const q of P.p) if (Math.abs(q.x - x) + Math.abs(q.z - z) < 1.3) return null;
    const film = role === 'tourist' || role === 'influencer', road = Math.atan2(o.dz * sd, o.dx * sd), along = Math.atan2(o.dx, -o.dz) + (this.rnd() < .5 ? Math.PI : 0), yaw = film ? road + Math.PI + (this.rnd() - .5) * 1.6 : this.rnd() < .5 ? road + (this.rnd() - .5) * .9 : along + (this.rnd() - .5) * .5;
    const id = P.who(x, z, film ? 'tour' : role === 'bro' ? 'work' : 'still'), p = P.make({ id: (SPARED.has(id) || id === 'builder' || id === 'sweeper') ? (film ? 'tourist_woman' : 'hoodie_man') : id, x, z, yaw, mode: 'stand', how: 'mark', home: [x, z, yaw], has0: { R: film ? 'film' : 'phone', has: ['phone'] } }); if (!p) return null;
    p.R = p.s0.R = film ? 'film' : 'phone'; p.L = p.s0.L = this.rnd() < .4 ? 'pocket' : null; p.has = ['phone']; this.cast(p, role); return p;
  }
  /** The part for the next one planted. */
  part() { const r = this.rnd(); return r < .3 ? 'tourist' : r < .52 ? 'bro' : r < .66 ? 'local' : r < .7 ? 'influencer' : 'scroller'; }
  /** The first street of a run: a line of people already looking at their phones, both sides, starting a few seconds ahead. */
  stock(B, fwd) { const S = this.o.streets; let n = 0; for (let d = 6.5, i = 0; d < 100; d += 11, i++) for (const sd of i < 2 ? [-1, 1] : [i & 1 ? 1 : -1]) { const q = S.nearest(B.x + fwd[0] * d, B.z + fwd[1] * d, 9, 5); if (q && this.plant(q.e, q.s, q.dx * fwd[0] + q.dz * fwd[1] > 0 ? sd : -sd, ['bro', 'tourist', 'scroller', 'bro', 'local'][n] ?? this.part(), B, 4)) n++; } return n; }
  /** Keeps enough of them ahead, wherever the rider goes. New ones appear too far off to be noticed. */
  feed(dt, B, fwd, live) {
    if ((this.next -= dt) > 0) return; this.next = .2; let ahead = 0; for (const p of this.list) if (p.d0 < 80 && (p.x - B.x) * fwd[0] + (p.z - B.z) * fwd[1] > 6 && this.o.streets.clear(B.x, B.z, p.x, p.z)) ahead++; /* whoever stands round a corner is no use */
    if (ahead < 5 && live) { // first somebody already there gets a phone out, as somebody always does
      let best = null, bs = 1e9; for (const p of this.P.p) { if (p.mark || p.robbed || p.how || (p.R && p.L) || p.lead || p.mode !== 'walk' || SPARED.has(p.id) || p.C.tags?.includes('run')) continue; const dx = p.x - B.x, dz = p.z - B.z, f = dx * fwd[0] + dz * fwd[1], side = Math.abs(dx * -fwd[1] + dz * fwd[0]); if (f < 20 || f > 78 || side > 26) continue; const c = side + Math.abs(f - 40) * .3 + hash(p.n, 5) * 14; if (c < bs && this.o.streets.clear(B.x, B.z, p.x, p.z)) { bs = c; best = p; } }
      if (best) { const side = best.R ? 'L' : 'R'; best[side] = best.s0[side] = 'phone'; /* the hand without the shopping */ best.has = [...(best.has || []).filter(h => !h.startsWith('phone')), side === 'L' ? 'phoneL' : 'phone']; this.cast(best); ahead++; }
    }
    for (let i = 0; i < 6 && ahead < 6; i++) { const a = (this.rnd() - .5) * (i & 1 ? 1.5 : .25), d = 40 + this.rnd() * 45, c = Math.cos(a), s = Math.sin(a), q = this.o.streets.nearest(B.x + (fwd[0] * c - fwd[1] * s) * d, B.z + (fwd[0] * s + fwd[1] * c) * d, 26, 5); if (q && this.plant(q.e, q.s, this.rnd() < .5 ? 1 : -1, this.part(), B, 36)) ahead++; }
  }
  /** Every step: who is a mark, who looks up, and whom the rider can reach. */
  update(dt, B, bike, live) {
    const P = this.P, fwd = bike.fwd(), L = this.list; L.length = 0; let best = null, bs = 1e9;
    for (const p of P.p) {
      if (p.robbed) continue; const d = p.d0 = Math.hypot(p.x - B.x, p.z - B.z); if (d > 90) continue;
      if (!p.mark) { if (!(p.R === 'phone' || p.L === 'phone') || SPARED.has(p.id) || p.C.tags?.includes('run') || (p.how !== 'bus' && hash(p.n, 77) > .2)) continue; this.cast(p); }
      const m = p.mark; L.push(p); if (d > 45) continue;
      // locals look up now and then; everybody else only when something is loud
      m.t += dt; const wary = m.role === 'local'; if (wary) { if (m.t > m.turn) { m.t = 0; m.up = !m.up; m.turn = m.up ? 1.1 + this.rnd() * .9 : 1.9 + this.rnd() * 2; } } else m.up = false; if (P.t > p.heed && P.t < p.stop) m.up = true; if (m.spook > 0) { m.spook -= dt; m.up = true; }
      if (!live) continue; const dx = p.x - B.x, dz = p.z - B.z, f = dx * fwd[0] + dz * fwd[1], side = dx * -fwd[1] + dz * fwd[0]; if (f < -1.6 || f > SEE || Math.abs(side) > 9) continue; m.side = side < 0 ? -1 : 1;
      const q = Math.max(0, f) + Math.abs(side) * 1.6 + (d < this.reach ? -20 : 0) + (m.up ? 2.5 : 0) - (p === this.target ? 1.2 : 0); if (q < bs) { bs = q; best = p; }
    }
    this.feed(dt, B, fwd, live); // after the count, or nobody would seem to be there
    this.target = best; this.near = !!best && best.d0 < this.reach;
    for (let i = this.angry.length - 1; i >= 0; i--) { const p = this.angry[i]; if (p.gone || (p.temper -= dt) < 0) { p.cross = false; if (!p.gone && p.mode !== 'chase') { p.L = p.s0.L = 'hip'; p.R = p.s0.R = null; } if (p.mode !== 'chase' || p.gone) this.angry.splice(i, 1); } }
  }
  /** Which part somebody is playing at this moment: a man on a crossing is a crossing zombie, whatever else he is. */
  role(p) { return p.mode === 'cross' && p.over && !['influencer', 'local'].includes(p.mark.role) ? 'zebra' : p.mark.role; }
  /** The phone leaves the hand. Returns what it was and what they say. */
  rob(p) { const role = this.role(p), m = p.mark; if (role === 'zebra' && m.role !== 'zebra') m.phone = phoneOf('zebra', this.rnd()); p.robbed = true; p.mark = null; p.has = p.has.filter(h => !h.startsWith('phone')); p.cross = true; p.temper = 5 + this.rnd() * 2; p.sp ||= 1.35; if (p.lead || p.e === undefined) p.lead = { gone: 1 }; if (p.mode === 'cross') { p.at.wait = 0; p.at = null; p.over = 0; }
    p.R = p.s0.R = 'rage'; p.L = p.s0.L = p.has.length ? p.L : 'rage'; if (p.mode !== 'sit') { p.mode = 'chase'; p.fast = 2.6 + this.rnd() * 1.6; p.until = this.P.clock + 2.6 + this.rnd() * 1.6; } this.angry.push(p); return { role, phone: m.phone, say: pick(ROLES[role].shout, this.rnd()) }; }
  /** Where the phone is, in the world: worked out from the bones the picture is drawn from. */
  hand(p, out) { const C = this.P.crowd, w = C.data.length / C.bones.image.height, o = p.row * w, d = C.data, b = o + ((p.L === 'phone') ? HANDS + 12 : HANDS), k = p.scale || 1, x = d[b + 3] * k * (p.wide || 1), y = d[b + 7] * k, z = d[b + 11] * k * (p.wide || 1), c = Math.cos(p.yaw), s = Math.sin(p.yaw); return out.set(p.x + c * x - s * z, p.y + y, p.z + s * x + c * z); }
}
export { angleTo, clamp };
