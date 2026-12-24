// The law: stars, cameras, and whoever comes after you. They ride the same streets, and lose you the way anyone would.
import * as THREE from 'three';
import { hash, clamp, damp, angleTo } from '../data.js';
import { Fleet } from '../world.js';
// top: metres a second. grab: how near they must get. turn: radians a second. see: how far they can see you
export const KIND = {
  bobby: { model: 'bobby', name: 'PCSO', who: 'a PCSO', top: 4.7, grab: 1.7, turn: 6, r: .3, see: 34, max: 4 },
  bike: { model: 'hire_cyclist', name: 'Police bike', who: 'a police bike', top: 9.2, grab: 1.9, turn: 3.2, r: .35, see: 46, max: 4, siren: .55, color: 0xd8f000 },
  car: { model: 'police_car', name: 'Area car', who: 'an area car', top: 12.6, grab: 3.1, turn: 1.9, r: 1, see: 62, max: 3, siren: 1 },
};
// who is out at each number of stars
const FORCE = [{}, { bobby: 1 }, { bobby: 2 }, { bobby: 2, bike: 1 }, { bobby: 2, bike: 2, car: 1 }, { bobby: 2, bike: 3, car: 2 }];

export class Heat {
  constructor(o) { this.o = o; this.units = []; this.k = 1; this.fleets = {}; this.reset(); }
  async load() { await Promise.all(Object.entries(KIND).map(async ([k, K]) => { this.fleets[k] = await new Fleet(this.o.scene, K.model, [], { live: true, near: 60, far: 160, maxNear: K.max, maxFar: K.max }).load(); })); return this; }
  rnd() { return hash(this.k++ + (this.seed | 0), 7717); }
  reset(seed = 0) { this.seed = seed; this.k = 1; this.v = 0; this.calm = 0; this.cool = 0; this.bust = 0; this.seen = false; this.by = null; this.units.length = 0; this.fresh = 0; this.next = 9; /* a few seconds' grace */ this.most = 0; this.cctv = 0; this.siren = 0; this.pan = 0; this.near = 99; this.hide = false; this.draw(0); }
  get stars() { return Math.min(5, Math.floor(this.v + 1e-6)); }
  /** You have been noticed. Returns the new number of stars if it went up. */
  add(k) { const a = this.stars; if (this.fresh > 0) k *= .3; /* word takes a moment to get round */ this.v = Math.min(5.6, this.v + k); this.calm = 0; const b = this.stars; this.most = Math.max(this.most, b); if (b > a) { this.fresh = 5; if (this.next < 3 || b > 2) this.next = Math.min(this.next, .5); return b; } return 0; }
  /** Sends one out: from a street some way off, out of the picture if possible. */
  send(kind, B, fwd) {
    const S = this.o.streets, K = KIND[kind]; let best = null, bs = -1e9; const lo = kind === 'bobby' ? 24 : 42, hi = kind === 'bobby' ? 40 : 75;
    for (let i = 0; i < 14; i++) { const a = this.rnd() * 6.283, d = lo + this.rnd() * (hi - lo), q = S.nearest(B.x + Math.cos(a) * d, B.z + Math.sin(a) * d, 24, kind === 'car' ? 5 : 6); if (!q) continue; const dx = q.x - B.x, dz = q.z - B.z, r = Math.hypot(dx, dz); if (r < lo * .8) continue; const ahead = (dx * fwd[0] + dz * fwd[1]) / r, open = S.clear(q.x, q.z, B.x, B.z), sc = this.rnd() * .5 - (open && ahead > .3 ? (kind === 'bobby' ? .2 : 1.2) : 0) - Math.max(0, r - 70) * .02 + (kind === 'bobby' ? ahead * .6 : 0); if (sc > bs) { bs = sc; best = q; } }
    if (!best) return null; const u = { kind, K, x: best.x, z: best.z, y: 0, yaw: Math.atan2(B.x - best.x, best.z - B.z), v: 0, t: 0, lost: 0, plan: null, at: 0, re: 0, color: K.color, scale: 1, phase: this.rnd() * 9, state: { siren: 1, roll: 0, crank: 0, speed: 0, brake: 0, direct: 1, calm: 0 } }; this.units.push(u); return u;
  }
  /** One step. Answers with what happened: { sent, cleared, busted }. */
  update(dt, B, bike, armed) {
    const S = this.o.streets, fwd = bike.fwd(), stars = this.stars, ev = {}, v = Math.abs(bike.v); this.seen = false; this.near = 99; this.siren = 0; this.pan = 0; let grab = 0, who = null;
    this.fresh -= dt; if ((this.next -= dt) <= 0 && stars) { this.next = 1.1; const F = FORCE[stars]; for (const k of ['car', 'bike', 'bobby']) if (this.units.filter(u => u.kind === k && !u.leave).length < (F[k] || 0)) { const u = this.send(k, B, fwd); if (u) { ev.sent = u; this.next = 2.2; } break; } }
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i], K = u.K, dx = B.x - u.x, dz = B.z - u.z, d = Math.hypot(dx, dz), open = d < K.see && S.clear(u.x, u.z, B.x, B.z); u.t += dt; u.d = d; this.near = Math.min(this.near, d);
      if (open && !u.leave) { this.seen = true; u.lost = 0; } else u.lost += dt; const F = FORCE[stars][u.kind] || 0; if (!stars || (F < 1 && u.lost > 1)) u.leave = true; if ((u.leave && (d > 40 && !open || u.lost > 14)) || d > 150 || (u.lost > 11 && d > 55)) { this.units.splice(i, 1); continue; }
      // the way there: straight at you when nothing is between, otherwise along the streets
      let tx = B.x, tz = B.z; if (u.leave) { tx = u.x - dx; tz = u.z - dz; } else if (!open || (u.kind === 'car' && d > 22)) { if ((u.re -= dt) <= 0) { u.re = 1 + this.rnd() * .6; const r = this.o.game.path(u.x, u.z, B.x, B.z); u.plan = r?.pts || null; u.at = 1; } if (u.plan) { while (u.at < u.plan.length - 1 && Math.hypot(u.plan[u.at][0] - u.x, u.plan[u.at][1] - u.z) < 3.5 + u.v * .25) u.at++; const q = u.plan[Math.min(u.at, u.plan.length - 1)]; if (q) { tx = q[0]; tz = q[1]; } } } else { const lead = clamp(d / 14, 0, .9); tx += fwd[0] * bike.v * lead; tz += fwd[1] * bike.v * lead; u.re = 0; }
      const want = Math.atan2(tx - u.x, u.z - tz), turn = angleTo(u.yaw, want), top = K.top * (1 + .035 * (stars - 1)) * (u.leave ? .6 : 1) * (d > 45 ? 1.18 : 1) * (u.kind === 'bobby' && u.t % 12 > 8 ? .4 : 1) /* out of puff */; u.yaw += clamp(turn * 5, -K.turn, K.turn) * dt * (u.kind === 'car' ? clamp(u.v / 4, .25, 1) : 1); u.roll = u.kind === 'bike' ? damp(u.roll || 0, -clamp(turn, -.5, .5) * .5, 6, dt) : 0;
      const slow = Math.abs(turn) > 1 ? .3 : Math.abs(turn) > .45 ? .62 : 1, stop = d < K.grab * .8 ? clamp(v / top, 0, 1) : 1; u.v = damp(u.v, top * slow * stop, u.kind === 'car' ? 1.3 : 2.6, dt); const q = { x: u.x + Math.sin(u.yaw) * u.v * dt, z: u.z - Math.cos(u.yaw) * u.v * dt };
      if (S.resolve(q, K.r)) u.v *= 1 - Math.min(.5, 3 * dt); if (u.kind !== 'car') S.bumpPosts(q, .25); for (const o of this.units) if (o !== u) { const ox = q.x - o.x, oz = q.z - o.z, r = Math.hypot(ox, oz), m = K.r + o.K.r + .6; if (r < m && r > .01) { q.x += ox / r * (m - r) * .5; q.z += oz / r * (m - r) * .5; } } if (this.o.traffic.hit(q, u.v)) u.v *= 1 - Math.min(.6, 4 * dt);
      const moved = Math.hypot(q.x - u.x, q.z - u.z); if (moved < u.v * dt * .3 && u.v > 1) { u.stuck = (u.stuck || 0) + dt; if (u.stuck > 1.6) { u.stuck = 0; u.re = 0; const g = S.nearest(q.x, q.z, 30, 6); if (g && d > 14) { q.x = g.x; q.z = g.z; } } } else u.stuck = 0; u.x = q.x; u.z = q.z; u.y = damp(u.y, S.height(u.x, u.z), 14, dt);
      const s = u.state; s.speed = u.v; s.roll += u.v * dt / .33; s.crank += u.v * dt / 1.05; s.brake = slow < .7 ? 1 : 0; if (u.kind === 'bobby') { u.gait = (u.gait || 0) + u.v * dt * 2.1; const k = clamp(u.v / 4, 0, 1); u.roll = Math.sin(u.gait) * .15 * k; u.pitch = -.16 * k; u.y += Math.abs(Math.sin(u.gait)) * .05 * k; s.direct = d < 16 ? 1 : .4; }
      if (K.siren && !u.leave) { const l = K.siren * clamp(1 - d / 95, 0, 1); if (l > this.siren) { this.siren = l; this.pan = clamp((-dx * -fwd[1] + -dz * fwd[0]) / (d || 1), -1, 1) * .7; } }
      if (d < K.grab && open && !u.leave && armed) { grab = Math.max(grab, u.kind === 'bobby' ? (v > 3 ? .25 : .45) : u.kind === 'car' && v > 5 ? .5 : 1); who = u; }
    }
    // being caught takes about a second: long enough to swerve out of
    if (grab) { this.bust = Math.min(1, this.bust + dt * grab * (v < 3 ? 1.05 : .62)); this.by = who.K.name; if (this.bust >= 1) ev.busted = who.K.who; } else this.bust = Math.max(0, this.bust - dt * .75);
    // laying low
    const dock = v < 2.5 && !!this.o.game.near(B.x, B.z) && this.near > 14; this.hide = dock && this.v >= 1; if (dock && this.v > 0) this.seen = false; if (this.seen) this.calm = 0; else this.calm += dt; const wait = dock ? .4 : 3; if (this.calm > wait && this.v > 0) { const a = this.stars; this.v = Math.max(0, this.v - dt * (dock ? .9 : .2)); if (this.stars < a) ev.cleared = this.stars + 1; } this.cool = this.calm > wait && this.v >= 1 ? 1 - (this.v - Math.floor(this.v)) : 0;
    return ev;
  }
  dispose() { for (const f of Object.values(this.fleets)) for (const c of [f?.a, f?.b]) for (const m of c?.meshes || []) m.removeFromParent(); }
  draw(t) { for (const k in this.fleets) { const f = this.fleets[k]; if (!f) continue; const B = this.o.bike.pos; f.list = this.units.filter(u => u.kind === k); f.place(B.x, B.z); f.draw(t); } }
}
