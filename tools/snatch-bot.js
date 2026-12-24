// A rider for tests: chases marks the way a player would, through the same controls. Runs inside the page (window.BOTS).
window.BOTS = {
  angle(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; },
  keys(o) { for (const k of ['go', 'brake', 'left', 'right', 'sprint']) LDN.K[k] = !!o[k]; },
  /** One decision. o: { snatch: may it rob, flee, home: follow the road only }. */
  think(o = {}) {
    const S = LDN.snatch, B = LDN.bike, p = B.pos, [fx, fz] = B.fwd(), st = LDN.streets; let best = null, bs = 1e9; const f = S.fence, hot = S.heat.near < 9 || S.heat.bust > 0; // with the law at your back you ride, and take only what is on the way
    if (o.snatch !== false && !hot) for (const q of S.marks.list) { const dx = q.x - p.x, dz = q.z - p.z, a = dx * fx + dz * fz, s = Math.abs(dx * -fz + dz * fx); if (a < 1 || a > 45 || s > 12 || q.mark?.up && a < 6) continue; const c = a + s * 2.5 - (q.mark?.phone.value || 0) / 300; if (c < bs) { bs = c; best = q; } }
    let tx, tz; const g = st.nearest(p.x, p.z, 40, 5) || { x: p.x, z: p.z, dx: fx, dz: fz, d: 0, e: 0, s: 0 }, way = g.dx * fx + g.dz * fz < 0 ? -1 : 1; // keep to the road, and swing towards the kerb where the mark is
    const n = st.nearest(p.x + fx * 9, p.z + fz * 9, 16, 5) || g; tx = n.x; tz = n.z; if (best) { const q = st.nearest(best.x, best.z, 14, 5); if (q) { const ox = best.x - q.x, oz = best.z - q.z, d = Math.hypot(ox, oz) || 1, r = Math.max(0, d - 2.1); if (Math.hypot(best.x - p.x, best.z - p.z) < 26) { tx = q.x + ox / d * r; tz = q.z + oz / d * r; } } }
    if (o.fence && f && S.bag > 0) { this.re = (this.re || 0) - 1; if (this.re <= 0 || !this.path) { this.re = 45; this.path = LDN.game.path(p.x, p.z, f.x, f.z)?.pts; this.at = 1; } const P = this.path; if (P) { while (this.at < P.length - 1 && Math.hypot(P[this.at][0] - p.x, P[this.at][1] - p.z) < 6) this.at++; [tx, tz] = P[Math.min(this.at, P.length - 1)]; } }
    const d = this.angle(B.yaw, Math.atan2(tx - p.x, p.z - tz)), v = B.v, cap = Math.abs(d) > 1 ? 3 : Math.abs(d) > .4 ? 6 : 15;
    if (v < .6) this.stuck = (this.stuck || 0) + 1; else this.stuck = 0; if (this.stuck > 50) { this.stuck = 0; LDN.A.unstick(); }
    this.keys({ go: v < cap, sprint: (o.boost || S.heat.near < 18) && v > 4 && Math.abs(d) < .4, brake: v > cap + 1.5, left: d < -.05, right: d > .05 });
    if (o.snatch !== false && S.marks.near && !S.marks.target.mark.up && S.wait <= 0) S.key('Space');
  },
  /** Plays for so many seconds of game time without drawing. stop() may end it early. */
  play(sec, o = {}, stop) { const S = LDN.snatch, log = []; let done = false, phones = S.phones, stars = 0; for (let i = 0; i < sec * 2 && !done && S.state === 'ride'; i++) LDN.step(.5, 1 / 30, () => { if (done || S.state !== 'ride') { this.keys({}); return; } S.stop = S.slow = 0; this.think(o); if (S.phones > phones) { phones = S.phones; log.push(`${(210 - S.left).toFixed(0)}s #${phones} ${[...S.haul.keys()].at(-1)}`); } if (S.heat.stars !== stars) { stars = S.heat.stars; log.push(`${(210 - S.left).toFixed(0)}s ${stars}*`); } if (stop?.()) done = true; }); this.keys({}); return log; },
  /** For long runs that nobody watches: nothing at all is sent to the graphics card, which is most of the work without a real one. */
  blind(on) { const r = LDN.renderer; if (on && !this.r0) { this.r0 = [r.render, r.compileAsync]; r.render = () => {}; r.compileAsync = async o => o; } else if (!on && this.r0) { [r.render, r.compileAsync] = this.r0; this.r0 = null; } },
  /** Draws one picture now. */
  draw() { const r = LDN.renderer; r.info.reset(); LDN.finish.render(LDN.scene, LDN.camera, LDN.sky.exposure * 1); const gl = r.getContext(), px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); },
};
