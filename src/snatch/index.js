// BORIS SNATCHES: Look Up, London! One run: ride, snatch, lose the law, sell up. docs/SNATCH.md says how the parts fit.
import * as THREE from 'three';
import { clamp, damp, hash, project } from '../data.js';
import { Marks } from './marks.js'; import { Heat } from './heat.js'; import { Fx, ICON } from './fx.js'; import { SnatchUI } from './ui.js'; import { SnatchSound } from './sound.js';
import { ROLES, NOT_TODAY, BUMPED, POLICE, NOTE, THOUGHTS, pick, multOf } from './loot.js';
export const RUN = 210, WINDOW = 9, KEY = 'boris-snatches', START = [51.51405, -.14095, 158]; // seconds; seconds to keep a streak; Regent Street, looking down to Piccadilly
const BONUS = 1.25, FAST = 10.5, BUS = /bus|routemaster/, calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Snatch {
  /** o: what main.js lends: scene, camera, bike, streets, traffic, game, sky, sound, root, I, A, place(lat, lon, yaw), mode (get and set), street(). */
  constructor(o) {
    this.o = o; this.on = true; this.state = 'title'; let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window */ } this.saved = { best: 0, runs: 0, phones: 0, music: true, ...s };
    this.marks = new Marks(o); this.heat = new Heat(o); this.fx = new Fx(o); this.sound = new SnatchSound(); this.touch = 0; this.held = {}; this.V = new THREE.Vector3(); this.shake = 0; this.kick = 0; this.stop = 0; this.slow = 0; this.arm = 0; this.t = 0; this.turn = 0; this.S = {}; this.wipe();
    const H = { start: () => this.start(), pause: () => this.pause(), resume: () => this.resume(), title: () => this.title(), snatch: () => this.press(), music: () => this.music(), hold: (k, v) => { this.wake(); this.held[k] = !!v; }, steer: x => { this.touch = clamp(x, -1, 1); }, menu: tab => o.A.menu(tab), classic: () => o.A.classic() };
    this.ui = new SnatchUI(o.root, H);
  }
  async load() { await this.heat.load(); return this; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.saved)); } catch { /* nothing to be done */ } }
  wipe() { this.left = RUN; this.banked = 0; this.bag = 0; this.phones = 0; this.streak = 0; this.chain = 0; this.bestStreak = 0; this.boost = 1; this.metres = 0; this.cctv = 0; this.dodged = 0; this.haul = new Map(); this.quotes = []; this.biggest = null; this.fence = null; this.wait = 0; this.wish = 0; this.last = -1; this.held = {}; this.touch = 0; this.ouch = 0; this.moan = 0; this.tired = false; this.free = 0; }
  get cash() { return this.banked + this.bag; }
  /** Browsers want a tap or a key first. */
  wake() { const s = this.o.sound; s.start(); if (s.c && this.heard !== s.c) { this.heard = s.c; this.sound.open(s.c, s.c.destination); this.sound.volume(s.vol ?? .8); this.sound.music(this.saved.music); } }
  music() { this.wake(); this.saved.music = this.sound.music(!this.saved.music); this.save(); return this.saved.music; }

  // ---- screens
  title() { this.on = true; this.state = 'title'; this.o.bike.hero?.disguise(true); this.o.root.classList.add('snatching'); this.o.mode = 'title'; this.o.legacy(false); this.wipe(); this.heat.reset(); this.fx.clear(); this.stop = this.slow = 0; this.o.bike.setView(1); this.o.place(...START); this.marks.reset(7); this.marks.stock(this.o.bike.pos, this.o.bike.fwd()); this.fresh = true; this.ui.screen('title', { best: this.saved.best, runs: this.saved.runs, music: this.saved.music }); }
  start() {
    this.wake(); this.sound.play('go'); this.wipe(); this.stop = this.slow = this.shake = 0; const seed = (Date.now() / 1000 | 0) % 99991; this.heat.reset(seed); this.fx.clear(); this.state = 'ride'; this.o.bike.setView(1); if (!this.fresh) this.o.place(...START); this.marks.reset(seed); if (!this.fresh) this.marks.stock(this.o.bike.pos, this.o.bike.fwd()); this.fresh = false; this.o.mode = 'ride'; this.o.legacy(true); this.o.bike.v = 3.5; this.saved.runs++; this.save(); this.ui.screen('ride'); this.ui.banner('GO!', 'Snatch the glowing phones. Avoid the ones looking up.', 'good');
  }
  pause() { if (this.state !== 'ride') return; this.state = 'pause'; this.held = {}; this.touch = 0; this.o.mode = 'pause'; this.o.legacy(false); this.sound.update(0, { heat: 0, siren: 0, pan: 0, streak: 0, riding: false }); this.ui.screen('pause', { phones: this.phones, cash: this.cash, music: this.saved.music }); }
  resume() { if (this.state !== 'pause') return; this.wake(); this.state = 'ride'; this.o.mode = 'ride'; this.o.legacy(true); this.ui.screen('ride'); }
  /** Over: caught, or out of time. */
  finish(by) {
    if (this.state !== 'ride') return; const busted = !!by, seized = busted ? Math.round(this.bag / 2) : 0, cash = this.cash - seized, isBest = cash > this.saved.best; this.state = 'over'; this.o.mode = 'title'; this.o.legacy(false); this.turn = 0; this.held = {}; this.touch = 0; if (isBest) this.saved.best = cash; this.saved.phones += this.phones; this.save();
    const R = this.R = { busted, by: by || null, cash, seized, phones: this.phones, streak: this.bestStreak, secs: Math.round(RUN - Math.max(0, this.left)), miles: this.metres / 1609.34, stars: this.heat.most, cctv: this.cctv, dodged: this.dodged, biggest: this.biggest, haul: [...this.haul.values()].sort((a, b) => b.value - a.value), street: this.o.street() || 'Regent Street', quotes: this.quotes.slice(-6), best: this.saved.best, isBest };
    this.sound.play(busted ? 'busted' : 'win'); if (busted) { this.ui.flash('busted'); this.ui.banner('BUSTED!', 'by ' + by, 'police'); this.shake = 1; } else this.ui.banner('TIME!', 'Home for tea', 'info'); this.endIn = busted ? 1.7 : 1.2;
  }

  // ---- the hand
  /** Keys that belong to the run. Returns true if this one did. */
  key(code) {
    if (!this.on) return false; this.wake();
    if (this.state === 'ride') { if (code === 'Space' || code === 'KeyE') this.press(); else if (code === 'KeyP' || code === 'Escape') this.pause(); else if (code === 'KeyM') this.ui.banner(this.music() ? 'MUSIC ON' : 'MUSIC OFF', '', 'info'); else if (code === 'KeyB') { this.sound.play('bell'); const p = this.o.bike.pos; this.o.traffic.people.bell(p.x, p.z); this.o.bike.hero?.bell(); } else if (code === 'KeyR') this.o.A.unstick(); else return ['KeyV', 'KeyT', 'KeyJ', 'KeyH'].includes(code); return true; }
    if (this.state === 'pause') { if (code === 'KeyP' || code === 'Escape') this.resume(); else if (code === 'KeyM') this.music(); return true; }
    if (code === 'KeyM') this.music(); else if (this.state === 'title' && (code === 'Space' || code === 'Enter')) this.start(); return true;
  }
  /** Away to the original ride. */
  leave() { this.on = false; this.state = 'away'; this.o.bike.hero?.disguise(false); this.o.root.classList.remove('snatching'); this.marks.off(); this.heat.reset(); this.fx.clear(); this.fx.frame(0, 0, { marks: [], units: [], hand() {} }); this.ui.screen('none'); this.o.bike.grab = this.o.bike.wide = 0; this.o.bike.away = 3.9; this.sound.update(0, { heat: 0, siren: 0, pan: 0, streak: 0, riding: false }); this.sound.music(false); }
  press() { if (this.state !== 'ride') return; this.wake(); if (this.wait > 0) return; const T = this.marks.target?.mark ? this.marks.target : null; if (T && T.d0 < this.marks.reach) return this.grab(T); if (T && T.d0 < this.marks.reach + 2.6) { this.wish = .34; return; } /* a little early: the hand waits */ this.miss(); }
  swipe(side) { this.arm = side === this.o.bike.grabSide && this.ready || 1e-3; this.o.bike.grabSide = side; this.sound.play('whoosh'); }
  miss() { this.swipe(this.marks.target?.mark?.side || 1); this.wait = .5; this.sound.play('miss'); }
  grab(p) {
    const o = this.o, B = o.bike, m = p.mark, side = m.side || 1; this.wish = 0; this.swipe(side); this.wait = .8; this.ui.hush(); this.muse = Math.max(this.muse || 0, 1.6); const at = this.head(p);
    if (m.up) { this.dodged++; this.wait = .6; m.spook = 2.5; p.dg = side; this.streak = 0; this.chain = 0; this.sound.play('dodge'); this.stop = calm ? 0 : .05; this.shake = Math.max(this.shake, .35); this.ui.bubble(pick(NOT_TODAY, this.marks.rnd()), at, 2200, 'alert'); this.ui.banner('SPOTTED!', 'They looked up. Streak lost.', 'bad'); this.star(this.heat.add(.7)); this.fx.burst(ICON.puff, p.x, p.y + 1.5, p.z, 6, { speed: 1.2, up: 1, g: 0, size: .7, life: .5, add: .4 }); return; }
    this.marks.hand(p, this.V); const hand = this.V.clone(), { role, phone, say } = this.marks.rob(p), quick = B.v > FAST; this.streak++; this.chain = WINDOW; this.bestStreak = Math.max(this.bestStreak, this.streak); const mult = multOf(this.streak), was = multOf(this.streak - 1), value = Math.round(phone.value * mult * (quick ? BONUS : 1)); this.phones++; this.bag += value; const h = this.haul.get(phone.name) || { name: phone.name, value: 0, n: 0 }; h.n++; h.value += phone.value; this.haul.set(phone.name, h); if (!this.biggest || value > this.biggest.value) this.biggest = { name: phone.name, value }; this.quotes.push(say); this.boost = Math.min(1, this.boost + .22);
    // everything at once: the world holds its breath, the phone flies, the till rings
    const rich = phone.value >= 1000; this.stop = calm ? 0 : rich ? .1 : .075; this.slow = calm ? 0 : .22; this.shake = Math.max(this.shake, rich ? .75 : .5); this.kick = rich ? 7 : 4.5; this.sound.play('yoink', { mult }); setTimeout(() => this.sound.oi({ pitch: .8 + this.marks.rnd() * .6, pan: side * .5, gain: .8 }), 260);
    const [fx, fz] = B.fwd(), run = { vx: fx * B.v * .55, vz: fz * B.v * .55 }; this.fx.burst(ICON.spark, hand.x, hand.y, hand.z, 9, { speed: 3.2, up: 2, size: .26, life: .4, g: 2, col: [1, .9, .4], add: 0, ...run }); this.fx.burst(ICON.puff, hand.x, hand.y, hand.z, 1, { speed: 0, up: 0, g: 0, size: 1.2, life: .16, add: 0 }); this.fx.fly(hand, rich).done = q => { this.fx.burst(rich ? ICON.note : ICON.coin, q.x, q.y, q.z, rich ? 14 : 7, { speed: 2, up: 3.4, size: rich ? .34 : .2, life: 1, ...run }); };
    const xy = this.project(hand.x, hand.y + .5, hand.z) || [innerWidth / 2, innerHeight * .45]; this.ui.loot({ name: phone.name + (quick ? ' · AT PACE' : ''), value, mult, x: xy[0], y: xy[1] }); this.ui.bubble(say, at, 2600, 'shout');
    if (mult > was) this.ui.banner(`YOINK STREAK ×${mult}!`, ['', '', 'Double money', 'Treble money', 'Quadruple money', 'Five times the money'][mult], 'good'); else if (NOTE[phone.name]) this.ui.banner(phone.name === 'Nokia 3310' ? 'NOKIA 3310' : 'YOINK!', NOTE[phone.name], 'good'); else this.ui.banner('YOINK!', ROLES[role].name, 'good');
    this.star(this.heat.add(ROLES[role].heat)); const live = role === 'influencer'; if (live || (this.heat.stars >= 1 && this.marks.rnd() < .26)) setTimeout(() => this.camera(live), 620); if (this.phones === 3 && !this.fence) this.shop(true);
  }
  camera(live) { if (this.state !== 'ride') return; this.cctv++; this.ui.flash('cctv'); this.sound.play('cctv'); this.ui.banner(live ? 'YOU’RE LIVE!' : 'CCTV SPOTTED!', live ? '41,000 people have your description' : 'Smile. 627,000 cameras in London.', 'police'); this.star(this.heat.add(.35)); }
  star(n) { if (!n) return; this.sound.play('star', { n }); setTimeout(() => { if (this.state === 'ride') this.ui.banner('WANTED ' + '★'.repeat(n), ['', 'A PCSO has put down his tea', 'Two PCSOs. One bike lock between them.', 'Police bike in pursuit', 'They’ve found the car keys', 'COBRA has been convened'][n], 'police'); }, 900); }
  /** A point over somebody's head, on the screen, asked again every frame. */
  head(p) { return () => p.gone ? null : this.project(p.x, p.y + 2.15 * (p.scale || 1) * (p.sit ? .8 : 1), p.z); }
  project(x, y, z) { const c = this.o.camera, v = (this.V3 ??= new THREE.Vector3()).set(x, y, z), d = v.distanceTo(c.position); v.project(c); if (v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.2) return null; return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, clamp(9 / d, .55, 1.15)]; }

  // ---- the shop
  shop(say) { const S = this.o.streets, B = this.o.bike.pos, f = this.o.bike.fwd(); let best = null, bs = -9; for (let i = 0; i < 26; i++) { const a = (this.marks.rnd() - .5) * 2.4, d = 130 + this.marks.rnd() * 110, x = B.x + (f[0] * Math.cos(a) - f[1] * Math.sin(a)) * d, z = B.z + (f[0] * Math.sin(a) + f[1] * Math.cos(a)) * d, q = S.nearest(x, z, 40, 6); if (!q || Math.hypot(q.x - B.x, q.z - B.z) < 100) continue; const sc = S.rank[q.e] * .22 - Math.abs(a) * .35 + this.marks.rnd() * .5; if (sc > bs) { bs = sc; best = q; } } if (!best) return; this.fence = { x: best.x, z: best.z }; if (say) setTimeout(() => this.state === 'ride' && this.ui.banner('UNLOCKING 4 U', 'Ride into the green light to sell: +25%, and it’s safe', 'info'), 2200); }
  sell() { const got = Math.round(this.bag * BONUS); this.banked += got; this.bag = 0; this.sound.play('bank'); this.heat.v = Math.max(0, this.heat.v - 1); this.shake = Math.max(this.shake, .3); const F = this.fence; this.fx.burst(ICON.note, F.x, 1.2, F.z, 26, { speed: 4, up: 6, size: .4, life: 1.6 }); this.ui.banner('SOLD! £' + got.toLocaleString('en-GB'), 'No receipt. One star forgotten.', 'good'); this.fence = null; this.free = 7; }

  // ---- every step
  /** How fast the world runs this frame: it stops for a moment when a phone leaves a hand. */
  pace(raw) { if (!this.on) return 1; if (this.stop > 0) { this.stop -= raw; return .02; } if (this.slow > 0) { this.slow -= raw; return .45; } return 1; }
  /** The run's say in what the rider does, before the bike moves. */
  steer(I, dt) {
    if (!this.on) return; if (this.state === 'over') { I.go = I.sprint = false; I.brake = this.o.bike.v > .2; I.steer = 0; return; } if (this.held.go) I.go = true; if (this.held.brake) { I.brake = true; I.go = false; } if (this.touch) I.steer = clamp(I.steer + this.touch, -1, 1); const wants = I.sprint || this.held.boost; if (this.boost <= 0) this.tired = true; if (this.tired && (!wants || this.boost > .35)) this.tired = false; I.sprint = !!wants && !this.tired && this.boost > 0; if (I.sprint) I.go = true; this.boost = clamp(this.boost + (I.sprint && this.o.bike.v > 1 ? -dt / 4.5 : dt / 8), 0, 1);
  }
  /** Ran into something with an engine. */
  crash(v, o) { if (this.state !== 'ride' || v < 4 || this.ouch > 0) return; this.ouch = 1.2; this.shake = 1; const id = this.o.traffic.types[o?.t]?.id || ''; if (BUS.test(id)) { this.sound.play('horn'); if (this.heat.stars >= 3) return this.finish('the No. 12 bus'); } this.sound.play('bump'); this.streak = 0; this.chain = 0; this.ui.banner('SMIDSY!', 'Sorry mate, I didn’t see you. Streak lost.', 'bad'); }
  update(dt) {
    if (!this.on) return; const o = this.o, B = o.bike, live = this.state === 'ride'; this.t += dt; if (this.state === 'pause') return; const p = B.pos; this.marks.update(dt, p, B, live);
    if (!live) { this.heat.update(dt, p, B, false); return; }
    this.left -= dt; this.metres += Math.abs(B.v) * dt; this.wait -= dt; this.ouch -= dt; this.moan -= dt; if (this.streak && (this.chain -= dt) <= 0) { this.streak = 0; } if (this.wish > 0) { this.wish -= dt; const T = this.marks.target; if (T?.mark && T.d0 < this.marks.reach) this.grab(T); else if (this.wish <= 0) this.miss(); }
    const hit = o.traffic.touch; if (hit && B.v > 3 && this.moan <= 0) { this.moan = 1.6; this.sound.play('bump'); this.shake = Math.max(this.shake, .4); this.ui.bubble(pick(BUMPED, this.marks.rnd()), this.head(hit), 1900, 'alert'); if (hit.mark) hit.mark.spook = 3; this.star(this.heat.add(.25)); }
    const ev = this.heat.update(dt, p, B, true); if (ev.sent) { const u = ev.sent; this.ui.bubble(pick(POLICE[u.kind], this.marks.rnd()), () => this.heat.units.includes(u) ? this.project(u.x, u.y + 2.4, u.z) : null, 3200, 'police'); if (u.kind !== 'bobby' || !this.told) { this.told = true; setTimeout(() => this.state === 'ride' && this.ui.banner(u.K.name.toUpperCase() + ' IN PURSUIT', u.kind === 'bobby' ? 'He has a whistle and he’s not afraid to blow it' : u.kind === 'bike' ? 'Hi-vis. Cycle clips. No mercy.' : 'Nee-naw, as they say', 'police'), 300); } } if (ev.cleared) { this.sound.play(this.heat.hide ? 'hide' : 'clear'); this.ui.banner(this.heat.stars ? 'LOST A STAR' : 'LOST ’EM!', this.heat.hide ? 'Just another Boris bike, officer' : 'Response times being what they are', 'good'); } if (ev.busted) return this.finish(ev.busted);
    if (this.fence) { if (Math.hypot(this.fence.x - p.x, this.fence.z - p.z) < 6.5 && this.bag > 0) this.sell(); else if (Math.hypot(this.fence.x - p.x, this.fence.z - p.z) > 330) this.shop(); } else if (this.phones >= 3 && this.bag > 0 && (this.free = (this.free || 0) - dt) <= 0) this.shop();
    const W = this.marks.target; if ((this.muse = (this.muse || 0) - dt) <= 0 && W?.mark && W !== this.mused && !W.mark.up && W.d0 > 5 && W.d0 < 17) { this.mused = W; this.muse = 2.4; this.ui.bubble(pick(THOUGHTS[this.marks.role(W)] || THOUGHTS.scroller, this.marks.rnd()), () => W.gone || W.robbed || W.d0 < 1 ? null : this.project(W.x, W.y + 3.3, W.z), 1900, 'thought'); }
    const s = Math.ceil(this.left); if (s <= 10 && s !== this.last) { this.last = s; this.sound.play('tick'); } if (this.left <= 0) this.finish(null);
  }
  /** After the camera has been set: shake, pictures in the street, and the HUD. */
  frame(raw, dt, camera) {
    if (!this.on) return; const o = this.o, B = o.bike, live = this.state === 'ride', M = this.marks, H = this.heat; if (this.state === 'pause') { return; }
    { const tall = clamp((1.15 - innerWidth / innerHeight) / .6, 0, 1); B.away = 3.9 + tall * 1.9; B.wide = tall * 15; const T = M.target; this.peek = damp(this.peek || 0, live && T?.mark && T.d0 < 9 ? -T.mark.side * .22 * tall * clamp((9 - T.d0) / 4, 0, 1) : 0, 5, raw); if (live && Math.abs(this.peek) > .004) camera.rotation.y += this.peek; } // on a phone held upright: more room, and a glance towards the mark at the kerb
    if (this.arm) { this.arm += raw / .62; if (this.arm >= 1) { this.arm = 0; this.ready = 0; } } else { const T = M.target, on = live && M.near && T?.mark && !T.mark.up && this.wait <= 0; if (on && !(this.ready > .02)) B.grabSide = T.mark.side || 1; this.ready = damp(this.ready || 0, on && B.grabSide === (T.mark.side || 1) ? .1 : 0, 9, raw); if (this.ready < .004) this.ready = 0; } /* the hand drifts out when a phone is in reach */ B.grab = this.arm || this.ready || 0; if (this.state === 'title') { const t = (this.turn + .42) % 5.2; B.grab = t < 1.5 ? Math.min(t / 1.5, .999) : 0; B.grabSide = -1; } /* practising */ if (this.state === 'over' && this.endIn > 0 && (this.endIn -= raw) <= 0) this.ui.screen('end', this.R);
    if (live) { if (this.shake > 0) { this.shake = Math.max(0, this.shake - raw * 2.6); if (!calm) { const k = this.shake ** 2 * .09, t = this.t * 60 + performance.now() * .05; camera.position.x += Math.sin(t * 1.3) * k; camera.position.y += Math.sin(t * 1.7 + 2) * k; camera.rotation.z += Math.sin(t * 1.1) * k * .3; } } this.kick = damp(this.kick, 0, 7, raw); const lean = B.stand * 4 - this.kick; if (!calm && Math.abs(lean) > .05) { camera.fov += lean; camera.updateProjectionMatrix(); } if (!calm && this.kick > .1) camera.rotation.z += this.kick * .007 * (B.grabSide || 1); camera.updateMatrixWorld(); }
    this.heat.draw(o.clock()); const F = this.F ??= { hand: (p, v) => M.hand(p, v) }; F.marks = M.list; F.target = M.target; F.near = M.near; F.live = live; F.title = this.state === 'title'; F.units = H.units; F.angry = M.angry; F.fence = live ? this.fence : null; F.reach = M.reach; this.fx.frame(dt, raw, F);
    this.sound.update(raw, { heat: live ? H.stars : 0, siren: live ? H.siren : 0, pan: H.pan, streak: this.streak, riding: live });
    if (live) { const S = this.S, T = M.target, f = this.fence, p = B.pos; S.t = Math.max(0, this.left); S.cash = this.banked; S.bag = this.bag; S.phones = this.phones; S.heat = H.stars; S.cool = H.cool; S.seen = H.seen && H.stars > 0; S.streak = this.streak; S.mult = multOf(this.streak); S.streakK = clamp(this.chain / WINDOW, 0, 1); S.boost = this.boost; S.rush = calm ? 0 : clamp((Math.abs(B.v) - 8.5) / 4, 0, .75) + (this.slow > 0 || this.arm > 0 && this.arm < .5 ? .35 : 0); S.bust = H.bust; S.mph = Math.round(Math.abs(B.v) * 2.237); S.hide = H.hide; if (T?.mark) { const q = this.tgt ??= {}; q.name = T.mark.phone.name; q.role = ROLES[M.role(T)].name; q.value = T.mark.phone.value; q.alert = T.mark.up; q.inReach = M.near; S.target = this.wait > 0 && this.arm ? null : q; /* first enjoy the last one */ } else S.target = null; if (f) { const q = this.fen ??= {}; let a = Math.atan2(f.x - p.x, p.z - f.z) - B.camYaw; q.turn = Math.atan2(Math.sin(a), Math.cos(a)); q.dist = Math.hypot(f.x - p.x, f.z - p.z); S.fence = q; } else S.fence = null; this.ui.frame(S); } else if (this.state === 'over') this.ui.frame({ ...this.S, target: null, bust: 0, fence: null });
  }
  /** The slow look round on the title and at the end. */
  view(camera, raw) {
    this.turn += raw; const B = this.o.bike, over = this.state === 'over', a = B.yaw + (over ? 2.6 : 2.75) + Math.sin(this.turn * .13) * .5, r = over ? 4.6 : 5.2, q = { x: B.pos.x + Math.sin(a) * r, z: B.pos.z - Math.cos(a) * r }; this.o.streets.resolve(q, .4); const wide = innerWidth > innerHeight; camera.position.set(q.x, B.y + (over ? 1.9 : 1.55), q.z); this.V.set(B.pos.x, B.y + (wide ? 1.25 : over ? 1.5 : .55), B.pos.z); camera.lookAt(this.V); if (wide && !over) camera.rotateY(.3); camera.fov = wide ? 52 : 62; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  dispose() { this.fx.dispose(); this.heat.dispose(); this.ui.el?.remove(); this.sound.music(false); }
}
export { project, hash };
