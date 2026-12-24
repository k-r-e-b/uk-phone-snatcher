// Every new sound of the Snatch Edition and its music, made in code with Web Audio: no samples. Silent, and without a single node, until open().
// Tools: node tools/snatch-sound.mjs renders all of it offline and measures it.
const num = (v, d) => Number.isFinite(v) ? v : d, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), semi = n => 2 ** (n / 12), hz = m => 440 * semi(m - 69);

/** One sound: its nodes, counted, and taken apart when the last source in it has ended. Times are seconds from its start. */
class Voice {
  constructor(S, bus, t, gain, pan) {
    this.S = S; this.c = S.c; this.t = t; this.nodes = []; this.src = []; this.left = 0; this.end = t; this.dead = false;
    this.out = this.add(this.c.createGain()); this.out.gain.value = gain; let n = this.out;
    if (pan !== undefined && this.c.createStereoPanner) { const p = this.add(this.c.createStereoPanner()); p.pan.value = pan; n = n.connect(p); }
    n.connect(bus); S.voices.add(this);
  }
  add(n) { this.nodes.push(n); this.S.live++; return n; }
  /** Moves a control through [seconds, value] points, exponentially (so values must be above zero). */
  path(p, at, pts) { pts.forEach(([d, v], i) => i ? p.exponentialRampToValueAtTime(v, this.t + at + d) : p.setValueAtTime(v, this.t + at + d)); return p; }
  filter(type, f, q = .7, to = this.out, at = 0) { const n = this.add(this.c.createBiquadFilter()); n.type = type; n.Q.value = q; Array.isArray(f) ? this.path(n.frequency, at, f) : n.frequency.value = f; n.connect(to); return n; }
  /** Up in a, held to h, gone at d; always lands on exactly nothing, so no click. */
  env(at, d, v, a = .003, h = 0, to = this.out) { const n = this.add(this.c.createGain()), g = n.gain, t = this.t + at; g.value = 0; g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + a); if (h > a) g.setValueAtTime(v, t + h); g.exponentialRampToValueAtTime(v * .001, t + d); g.linearRampToValueAtTime(0, t + d + .006); n.connect(to); return n; }
  run(s, at, d, off) { const a = this.t + at, b = a + d + .01; off === undefined ? s.start(a) : s.start(a, off); s.stop(b); this.src.push(s); this.left++; this.end = Math.max(this.end, b); s.onended = () => { if (!--this.left) this.kill(); }; return s; }
  /** A tone. f: hertz or a path. */
  tone(type, f, at, d, v, { a, h, to, det = 0 } = {}) { const o = this.add(this.c.createOscillator()); typeof type === 'string' ? o.type = type : o.setPeriodicWave(type); Array.isArray(f) ? this.path(o.frequency, at, f) : o.frequency.value = f; if (det) o.detune.value = det; o.connect(this.env(at, d, v, a, h, to)); return this.run(o, at, d); }
  /** Filtered noise. f: hertz or a path; type null leaves it unfiltered. */
  noise(type, f, q, at, d, v, { a, h, to } = {}) { const s = this.add(this.c.createBufferSource()); s.buffer = this.S.hiss; s.loop = true; const g = this.env(at, d, v, a, h, to); s.connect(type ? this.filter(type, f, q, g, at) : g); return this.run(s, at, d, this.S.rnd() * 1.5); }
  /** A slow wave that leans on a control. */
  lfo(p, rate, depth, at, d, type = 'sine') { const o = this.add(this.c.createOscillator()), g = this.add(this.c.createGain()); o.type = type; o.frequency.value = rate; g.gain.value = depth; o.connect(g).connect(p); return this.run(o, at, d); }
  /** Struck metal: partials that die faster the higher they are. */
  metal(f, at, d, v, parts = [1, 2.01, 2.76, 4.07]) { parts.forEach((k, i) => { if (f * k < 15000) this.tone('sine', f * k, at, d / (1 + i * .45), v / (1 + i * .9), { a: .0015 }); }); }
  brass(f, at, d, v, { h = d * .6, open = 1800, a = .018, to } = {}) { const l = this.filter('lowpass', [[0, 350], [a * 2.2, open], [d, open * .5]], 1.2, to, at); for (const c of [-7, 7]) this.tone('sawtooth', f, at, d, v * .5, { a, h, to: l, det: c }); }
  hush() { if (this.dead || this.fading) return; this.fading = true; const t = Math.max(this.c.currentTime, this.t); this.out.gain.setTargetAtTime(0, t, .004); this.end = t + .035; for (const s of this.src) try { s.stop(this.end); } catch { /* already over */ } }
  kill() { if (this.dead) return; this.dead = true; for (const n of this.nodes) { n.onended = null; n.disconnect(); } this.S.live -= this.nodes.length; this.S.voices.delete(this); this.nodes = this.src = []; }
}

// name: [loudness, how far the music steps back (0..1), for how long, the recipe]
const FX = {
  yoink: [1.6, .7, .5, (v, o) => {
    const m = clamp(Math.round(num(o.mult, 1)), 1, 5) - 1, k = semi([0, 2, 4, 7, 9][m]), hi = 1 + m * .18;
    v.tone('sine', [[0, 950 * k], [.035, 210]], 0, .045, .5, { a: .001 }); // the pop: something is felt at once
    v.noise('bandpass', [[0, 700], [.13, 4200 * hi], [.2, 1800]], 1.1, 0, .2, .55, { a: .003, h: .07 });
    const lip = v.filter('lowpass', [[0, 500], [.1, 3000 * hi], [.23, 800]], 5); // y -> oi -> nk
    for (const [t, g] of [['sawtooth', .2], ['triangle', .34]]) { const y = v.tone(t, [[0, 190 * k], [.1, 820 * k], [.15, 640 * k], [.23, 700 * k]], 0, .235, g, { a: .003, h: .15, to: lip }); v.lfo(y.frequency, 26, 45 * k, .1, .135); }
    v.noise('highpass', 2600, .7, .165, .035, .3, { a: .001 }); v.tone('square', 330 * k, .165, .03, .1, { a: .001 }); // ka
    v.noise('highpass', 5200, .7, .215, .07, .17 + m * .02, { a: .001 }); v.metal(1568 * k, .215, .42, .3, [1, 1.5, 2.01, 3.02, 4.1]); // ching
    for (let i = 0; i < m; i++) v.metal(2093 * k * semi([4, 7, 12, 16][i]) / (m > 2 ? 1.5 : 1), .265 + i * .045, .2, .1, [1, 2.01]); // and change
  }],
  miss: [1.9, .2, .2, v => { v.noise('bandpass', [[0, 2600], [.18, 500]], 1.4, 0, .19, .6, { a: .012 }); v.tone('triangle', [[0, 330], [.2, 120]], .08, .2, .4, { a: .006 }); }],
  dodge: [1.15, .4, .6, v => { // a balloon that has thought better of it
    const am = v.add(v.c.createGain()); am.gain.value = .55; am.connect(v.out); const fl = v.lfo(am.gain, 34, .45, 0, .68, 'triangle'); v.path(fl.frequency, 0, [[0, 38], [.66, 11]]);
    const f = v.filter('bandpass', [[0, 1500], [.66, 380]], 1.6, am); v.tone('sawtooth', [[0, 480], [.12, 540], [.66, 85]], 0, .67, .75, { a: .008, h: .42, to: f }); v.noise('bandpass', [[0, 3200], [.66, 700]], 1.2, 0, .67, .32, { a: .01, h: .3, to: am }); v.tone('sine', [[0, 120], [.07, 260]], .69, .07, .3);
  }],
  cctv: [1.7, .4, .4, v => { [[0, 3400, .4], [.055, 2100, .5], [.075, 4200, .25]].forEach(([t, f, g]) => v.noise('bandpass', f, 1.2, t, .028, g * 1.5, { a: .001 })); v.tone('sine', [[0, 190], [.03, 90]], .055, .04, .3, { a: .001 }); for (const t of [.17, .28]) v.tone('triangle', 1850, t, .075, .28, { a: .003, h: .05 }); }],
  star: [.85, .5, .7, (v, o) => {
    const n = clamp(Math.round(num(o.n, 1)), 1, 5), r = 196 * semi(n * 2), S = .07, T = n * S; for (let i = 0; i < n; i++) v.brass(r * semi([0, 3, 6, 9, 12][i]), i * S, .1, .42, { a: .006, open: 2400 });
    for (const s of [0, 6, 12, 15].slice(0, 2 + (n > 1) + (n > 3))) v.brass(r * 2 * semi(s) / (s > 6 ? 2 : 1), T, .5, .3, { a: .008, h: .16, open: 1900 + n * 420 }); v.tone('sine', [[0, 150], [.2, 48]], T, .26, .5); v.noise('highpass', 5000, .7, T, .32, .1);
  }],
  busted: [.85, .85, 2.3, v => {
    for (let i = 0; i < 5; i++) { v.noise('bandpass', 3300 + i * 260, 3, i * .034, .018, .6, { a: .001 }); v.metal(2500 + i * 170, i * .034, .035, .1, [1, 1.63]); } v.noise('bandpass', 1900, 2, .23, .04, .8, { a: .001 }); v.metal(1750, .23, .16, .2, [1, 1.51, 2.63]);
    [[.42, 62, .3], [.76, 61, .3], [1.1, 60, .3], [1.44, 59, .86]].forEach(([t, m, d], i) => { const f = hz(m), wah = v.filter('bandpass', [[0, 420], [d * .35, 1500], [d, 380]], .9, v.out, t), last = i === 3; for (const c of [-8, 8]) { const b = v.tone('sawtooth', last ? [[0, f], [.45, f * .985], [d, f * .88]] : [[0, f * 1.02], [d, f * .97]], t, d, .55, { a: .03, h: d * .62, to: wah, det: c }); if (last) v.lfo(b.frequency, 5.6, f * .022, t, d); } v.tone('triangle', f / 2, t, d, .22, { a: .03, h: d * .5 }); });
  }],
  bank: [1.5, .6, 1.1, v => {
    for (let i = 0; i < 9; i++) v.metal(2300 + v.S.rnd() * 1700, i * .05 + v.S.rnd() * .018, .13 + i * .012, .22, [1, 1.47, 2.09]);
    for (let i = 0; i < 9; i++) v.tone('triangle', [1200, 2200, 1650, 2200, 1200, 1900, 2400, 1400, 2200][i], .52 + i * .026, .026, .2, { a: .002, h: .02 }); v.noise('bandpass', 2000, 2, .52, .24, .1, { a: .01, h: .2 });
    [[.79, 76], [.87, 81], [.95, 88]].forEach(([t, m], i) => v.tone('triangle', hz(m), t, i === 2 ? .32 : .09, .32, { a: .003 }));
  }],
  horn: [.75, .4, .6, v => { const l = v.filter('lowpass', 1500, .8), b = v.filter('highpass', 160, .7, l); for (const [t, d] of [[0, .16], [.22, .42]]) for (const f of [311, 392, 466]) v.tone('sawtooth', [[0, f * .97], [.03, f]], t, d, .3, { a: .012, h: d * .8, to: b, det: f % 9 }); }],
  bell: [.7, .25, .4, v => { for (const t of [0, .17]) { v.metal(2349, t, .5, .42, [1, 1.52, 2.74, 3.9]); v.noise('highpass', 5000, .7, t, .012, .25, { a: .001 }); } }],
  tick: [1.5, .1, .1, (v, o) => { const n = Math.round(num(o.n, 10)), f = (n % 2 ? 1250 : 940) * (n <= 3 ? 1.33 : 1); v.tone('sine', [[0, f * 1.5], [.012, f]], 0, .09, .8, { a: .001, h: .02 }); v.noise('bandpass', f * 2.5, 3, 0, .02, .4, { a: .001 }); }],
  go: [.8, .4, .7, v => { [60, 65, 68].forEach((m, i) => v.brass(hz(m), i * .075, .09, .4, { a: .005, open: 2600 })); for (const m of [65, 72, 77, 80]) v.brass(hz(m), .23, .5, .26, { a: .006, h: .2, open: 3600 }); v.metal(hz(101), .23, .45, .16); v.tone('sine', [[0, 170], [.16, 50]], .23, .22, .5); }],
  win: [1, .7, 1.7, v => { [[0, 65, .11], [.13, 65, .09], [.26, 70, .2], [.49, 67, .11], [.62, 72, .2]].forEach(([t, m, d]) => { v.brass(hz(m), t, d, .4, { a: .01, open: 2800 }); v.brass(hz(m - 5), t, d, .24, { a: .01 }); }); for (const m of [53, 65, 69, 72, 77]) v.brass(hz(m), .87, .85, .24, { a: .015, h: .5, open: 3400 }); for (let i = 0; i < 6; i++) v.metal(hz([89, 93, 96, 101, 105, 108][i]), .87 + i * .06, .35, .09, [1, 2.01]); v.noise('highpass', 4500, .7, .87, .5, .1); }],
  ui: [1.1, 0, 0, v => { v.tone('triangle', [[0, 620], [.03, 930]], 0, .065, .55, { a: .002 }); }],
  whoosh: [.9, .15, .3, v => { v.noise('bandpass', [[0, 380], [.15, 2400], [.36, 500]], 1.1, 0, .36, .9, { a: .09, h: .14 }); }],
  bump: [1.4, .3, .25, v => { v.tone('sine', [[0, 170], [.13, 48]], 0, .19, .9, { a: .002 }); v.noise('lowpass', [[0, 2600], [.1, 300]], .8, 0, .11, 1, { a: .001, h: .02 }); v.tone('triangle', [[0, 420], [.05, 260]], .015, .06, .25); }],
  clear: [1.4, .5, 1, v => { v.noise('bandpass', [[0, 1500], [.55, 520]], 1.6, 0, .56, .6, { a: .09, h: .2 }); v.noise('bandpass', [[0, 2900], [.5, 1900]], 3, 0, .5, .3, { a: .09, h: .15 }); [[.4, 77], [.52, 81], [.64, 84]].forEach(([t, m]) => v.metal(hz(m), t, .6, .28, [1, 2.01, 3.02])); }],
  hide: [1.6, .4, .4, v => { v.noise('lowpass', [[0, 1900], [.22, 180]], .9, 0, .24, .8, { a: .015 }); v.noise('bandpass', 4200, 1.3, .16, .34, .16, { a: .06, h: .2 }); v.tone('triangle', [[0, 392], [.09, 262]], .06, .16, .4, { a: .004 }); }],
};

// The music: 132 beats a minute, F minor, 32 bars before it comes round. All of it our own.
const S16 = 60 / 132 / 4, SWING = S16 * .2, AHEAD = .35, BARS = 32, MAX_FX = 14, MAX_MUSIC = 70;
const CHORD = { f: [29, [56, 60, 63, 67]], d: [25, [56, 60, 61, 65]], b: [34, [58, 61, 65, 68]], c: [24, [58, 61, 64, 67]], a: [32, [55, 60, 63, 67]], e: [27, [56, 58, 63, 67]], g: [30, [58, 61, 65, 66]] };
const SONG = ['f', 'd', 'b', 'c', 'f', 'd', 'g', 'c',   'f', 'd', 'b', 'c', 'a', 'e', 'd', 'c',   'a', 'e', 'd', 'f', 'b', 'e', 'a', 'c',   'f', 'f', 'g', 'g', 'b', 'd', 'c', 'c'];
const STAB = [[3, 6, 11], [2, 6, 13], [3, 9, 14], [0, 3, 6, 11, 14]];
const BASS = [[[0, 2.4, 0], [3, 1, 0], [6, 1.4, 12], [10, 3, 0], [14, 1, 7]], [[0, 1.4, 0], [5, 1, 12], [7, 2, 0], [11, 2, 10], [14, 1.4, 12]], [[0, 3.4, 0], [6, 1, 0], [7, 1, 7], [10, 2, 12], [13, 2, 0]], [[0, 5, 0], [10, 4, 0]]];
const CHOP = [[[2, 3, 'e'], [5, 2, 'o'], [11, 3, 'a']], [[3, 1, 'o'], [6, 2, 'e'], [7, 2, 'e'], [14, 3, 'a']]];
const VOWEL = { a: [800, 1250], e: [480, 1900], o: [430, 820] };
const luck = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }; // the same every time round

export class SnatchSound {
  constructor() { this.c = null; this.vol = 1; this.on = true; this.voices = new Set(); this.live = 0; this.last = {}; this.heat = 0; this.streak = 0; this.riding = true; this.seed = 7; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  /** The game's audio context and the node to play into. Once. */
  open(c, out) {
    if (this.c || !c) return; this.c = c; this.tape = typeof c.startRendering === 'function';
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, F = (type, f, to, q = .7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
    // master: glue, no rumble, and a soft ceiling that nothing gets through
    this.out = G(this.vol, out || c.destination); const roof = c.createWaveShaper(), N = 2049; roof.curve = Float32Array.from({ length: N }, (_, i) => { const x = i / (N - 1) * 2 - 1, a = Math.abs(x); return Math.sign(x) * (a < .7 ? a : .7 + .25 * Math.tanh((a - .7) / .25)); }); roof.connect(this.out);
    const glue = c.createDynamicsCompressor(); glue.threshold.value = -12; glue.knee.value = 10; glue.ratio.value = 4; glue.attack.value = .004; glue.release.value = .14; glue.connect(F('highpass', 28, roof)); this.master = G(.72, glue);
    this.fx = G(1, this.master); this.mus = G(this.on ? 1 : 0, this.master); this.duck = G(1, this.mus); this.tone = F('lowpass', 4800, this.duck, .5); this.band = G(.2, this.tone); this.hats = F('highpass', 7200, this.band);
    this.hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = this.rnd() * 2 - 1;
    this.organ = c.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .7, .45, .3, 0, .16, 0, .12]));
  }

  play(name, o) { if (!this.c || !Object.hasOwn(FX, name)) return; const [gain, duck, len, make] = FX[name]; this.shot(name, o || {}, gain, duck, len, make); }

  /** "OI!" { pitch 1 is a bloke, from about 1.4 a woman, pan, gain } */
  oi(o) {
    if (!this.c) return; o = o || {}; const p = clamp(num(o.pitch, .85 + this.rnd() * .95), .5, 2.6), w = p > 1.35 ? 1.17 : p < .8 ? .93 : 1;
    this.shot('oi', o, .85, .4, .45, v => {
      const f = 150 * p, L = .43, src = v.add(v.c.createGain()); src.gain.value = 1;
      [[[480, 460, 300], 6, 1], [[820, 900, 2150], 8, 1.5], [[2500, 2500, 2950], 9, 1.3], [[3500, 3500, 3700], 9, .7]].forEach(([[a, b, i], q, g]) => { const e = v.env(0, L, g * 1.5, .012, .27), n = v.filter('bandpass', [[0, a * w], [.14, b * w], [.27, i * w], [L, i * w]], q, e); src.connect(n); });
      for (const c of [-9, 9]) { const s = v.tone('sawtooth', [[0, f * .92], [.07, f * 1.3], [.2, f * 1.18], [L, f * .74]], 0, L, .8, { a: .006, h: L - .02, to: src, det: c }); v.lfo(s.frequency, 31, f * .03, 0, L); } // a little gravel
      v.noise(null, 0, 0, 0, L, .1, { a: .004, h: .1, to: src });
    });
  }

  shot(name, o, gain, duck, len, make) {
    const c = this.c, t = c.currentTime, asleep = c.state !== 'running' && !this.tape; let n = 0, old = null;
    if (t - (this.last[name] ?? -1) < .025) return; for (const v of this.voices) if (!v.song && !v.fading) { n++; old ??= v; }
    if (asleep && n > 1) return; /* asleep: do not save up a crowd of noises for the moment it wakes */ if (n >= MAX_FX) old.hush();
    this.last[name] = t; const v = new Voice(this, this.fx, t, gain * clamp(num(o.gain, 1), 0, 1.5), clamp(num(o.pan, 0), -1, 1)); make(v, o);
    if (duck) { if (t + len < (this.duckEnd || 0) && 1 - duck > this.duckTo) return; const g = this.duck.gain; this.duckTo = 1 - duck; this.duckEnd = t + len; g.cancelScheduledValues(t); g.setTargetAtTime(1 - duck, t, .012); g.setTargetAtTime(1, t + len, .16); }
  }

  /** Every frame. */
  update(dt, s) {
    const c = this.c; if (!c) return; s = s || {}; this.heat = clamp(num(s.heat, 0), 0, 5); this.streak = Math.max(0, num(s.streak, 0)); this.riding = s.riding !== false; const now = c.currentTime;
    if (now - (this.swept ?? -1) > .5) { this.swept = now; for (const v of this.voices) if (v.end < now - .3) v.kill(); }
    this.wail(now, this.heat >= 3 && this.riding ? clamp(num(s.siren, 0), 0, 1) : 0, clamp(num(s.pan, 0), -1, 1));
    if (!this.on) return;
    const open = this.riding ? 4800 + Math.min(this.streak, 10) * 950 + this.heat * 250 : 750; if (open !== this.wide) { this.wide = open; this.tone.frequency.setTargetAtTime(open, now, .25); }
    // Notes are written a third of a second ahead. After a gap the missed ones are skipped, and the beat stays where it was.
    this.t0 ??= now + .05; this.step = Math.max(this.step || 0, Math.ceil((now + .004 - this.t0) / S16)); for (let t; (t = this.t0 + this.step * S16) < now + AHEAD; this.step++) this.bar(this.step % (BARS * 16), t);
  }

  /** Nee-naw. It has to be asked for again and again: half a second without update() and it fades by itself. */
  wail(now, near, pan) {
    let w = this.siren; const c = this.c; if (!w && near < .01) return;
    if (!w) {
      const add = n => { w.nodes.push(n); this.live++; return n; }; w = this.siren = { nodes: [], src: [], at: -1, quiet: now };
      w.g = add(c.createGain()); w.g.gain.value = 0; w.lp = add(c.createBiquadFilter()); w.lp.type = 'lowpass'; w.lp.frequency.value = 900; const hp = add(c.createBiquadFilter()); hp.type = 'highpass'; hp.frequency.value = 330; w.p = c.createStereoPanner ? add(c.createStereoPanner()) : null; if (w.p) w.p.pan.value = pan; hp.connect(w.lp).connect(w.g); (w.p ? w.g.connect(w.p) : w.g).connect(this.master);
      const flip = add(c.createOscillator()), by = add(c.createGain()); flip.type = 'square'; flip.frequency.value = 1; by.gain.value = 72.5; flip.connect(by); w.src.push(flip); // half a second of 585, half a second of 440
      for (const [type, v] of [['triangle', .75], ['sawtooth', .25]]) { const o = add(c.createOscillator()), g = add(c.createGain()); o.type = type; o.frequency.value = 512.5; by.connect(o.frequency); g.gain.value = v; o.connect(g).connect(hp); w.src.push(o); } for (const o of w.src) o.start(now);
    }
    if (near >= .01) w.quiet = now; else if (now - w.quiet > 1.6) { for (const o of w.src) o.stop(); for (const n of w.nodes) n.disconnect(); this.live -= w.nodes.length; this.siren = null; return; }
    if (now - w.at < .06) return; w.at = now; const g = w.g.gain; g.cancelScheduledValues(now); g.setTargetAtTime(.12 * near ** 1.4, now, .14); g.setTargetAtTime(0, now + .5, .15); w.lp.frequency.setTargetAtTime(800 + 1300 * near, now, .15); w.p?.pan.setTargetAtTime(pan * .85, now, .1);
  }

  /** One sixteenth of the tune: i counts round the 32 bars, t is when. */
  bar(i, t) {
    if (this.voices.size > MAX_MUSIC) return; const b = i >> 4, s = i & 15, part = b >> 3, last = (b & 7) === 7, H = this.heat, K = this.streak, thin = part === 3 && b < 28 && H < 3 && K < 5, [root, notes] = CHORD[SONG[b]]; if (s & 1) t += SWING;
    const V = (bus = this.band, g = 1) => { const v = new Voice(this, bus, t, g); v.song = true; return v; };
    // drums: nothing on the third beat, that is the whole trick
    if (s === 0 || (s === 10 && !thin) || (s === 7 && (b & 3) === 3 && !thin) || (s === 15 && (b & 1) && K >= 3)) V().tone('sine', [[0, 165], [.045, 62], [.2, 44]], 0, .21, s === 0 ? .8 : .68, { a: .002 });
    if (s === 4 || s === 12) { const v = V(); v.noise('bandpass', 1700, .8, 0, .13, .75, { a: .001 }); v.noise('bandpass', 2100, 1, .011, .07, .4, { a: .001 }); v.tone('triangle', [[0, 260], [.05, 180]], 0, .07, .4, { a: .001 }); }
    if (s === 7 || (s === 14 && b & 1) || (last && s > 12) || (H >= 4 && s === 9)) V().tone('triangle', [[0, 1900], [.008, 820]], 0, .035, .3 + .1 * luck(i), { a: .001 });
    const off = (s & 3) === 2; if (off || (s & 1 && (luck(i) > .35 || K >= 4 || H >= 3)) || (H >= 4 && !(s & 1))) V(this.hats).noise(null, 0, 0, 0, off ? .085 : .035, off ? 1 : .4 + .3 * luck(i + 9), { a: .001 });
    if (K >= 6 && off) V(this.hats).noise(null, 0, 0, 0, .19, .55, { a: .02 }); // open hats for a long streak
    // bass: two saws that disagree, and a sine that does not
    for (const [at, len, up] of BASS[thin ? 3 : part === 2 ? 2 : (b & 1)]) if (at === s) { const v = V(), d = len * S16, f = hz(root + 12 + (up === 12 && K < 2 ? 0 : up)), l = v.filter('lowpass', [[0, 420 + 70 * Math.min(K, 8)], [d, 240]], 2); for (const c of [-14, 14]) v.tone('sawtooth', f, 0, d, .3, { a: .006, h: d * .7, to: l, det: c }); v.tone('sine', f, 0, d, .26, { a: .006, h: d * .75 }); }
    // organ stabs: fuller as the streak grows
    if (STAB[K >= 5 ? 3 : (b + part) % 3].includes(s) && !(thin && s > 6)) { const v = V(), n = K >= 2 ? 4 : 3; for (let k = 0; k < n; k++) v.tone(this.organ, hz(notes[k] + (K >= 8 && k === 3 ? 12 : 0)), 0, .16, .3, { a: .003, h: .07 }); }
    // chopped voices: the third part, or anyone on a streak
    if (part === 2 || K >= 4 || (last && part)) for (const [at, k, w] of CHOP[b & 1]) if (at === s) { const v = V(), f = hz(notes[k] + (b & 2 ? 0 : 12) - (k === 3 ? 12 : 0)), e = v.env(0, .15, 2.2, .006, .08); const [f1, f2] = VOWEL[w], a = v.filter('bandpass', f1, 5, e), c = v.filter('bandpass', f2, 7, e), m = v.add(this.c.createGain()); m.connect(a); m.connect(c); v.tone('sawtooth', [[0, f * .94], [.03, f]], 0, .15, .7, { h: .14, to: m }); }
    // trouble: two notes that should not be neighbours, quicker and louder with every star
    if (H >= 1 && (H >= 3 ? !(s & 1) : (s & 3) === 0)) V().tone('sawtooth', hz(s & 2 || (s & 7) === 4 ? 73 : 72), 0, .1, (.06 + .035 * H), { a: .004 });
    if (H >= 4 && !(s & 1)) V().tone('square', hz(root + 12 + (s === 14 ? 1 : 0)), 0, .07, .2, { a: .003 });
  }

  /** On, off, or with nothing given the other way round. Returns what it is now. */
  music(on) { this.on = on === undefined ? !this.on : !!on; if (this.c) this.mus.gain.setTargetAtTime(this.on ? 1 : 0, this.c.currentTime, .05); return this.on; }
  volume(v) { this.vol = clamp(num(v, 1), 0, 1); if (this.c) this.out.gain.setTargetAtTime(this.vol, this.c.currentTime, .04); }
}
export const NAMES = Object.keys(FX);
