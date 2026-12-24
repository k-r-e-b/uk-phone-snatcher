// What is drawn over the street: title, HUD, touch controls, pause, front page. DOM only; the contract is in docs/SNATCH.md.
// The page must also load snatch.css.
import { esc, money, clock, count, rank, headline, strap, story, inside, report, share, tip, PSA } from './copy.js';

const raw = s => ({ raw: s });
// Everything put into html`` is escaped unless wrapped in raw() or itself made by html``
const html = (s, ...v) => raw(s.reduce((a, t, i) => a + [].concat(v[i - 1]).map(x => x?.raw ?? esc(x)).join('') + t));
const HELMET = raw('<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2a2 2 0 0 1 2 2.3C23.5 5.5 26 13 26 22H6C6 13 8.5 5.5 14 4.3A2 2 0 0 1 16 2zM4 23.5h24l2.5 5h-29z"/><path class="badge" d="m16 9.5 1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-1.9-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z"/></svg>');
const EYES = raw('<svg class="eyes" viewBox="0 0 40 24" aria-hidden="true"><ellipse cx="11" cy="12" rx="9" ry="11" fill="#fff" stroke="#14161a" stroke-width="2"/><ellipse cx="29" cy="12" rx="9" ry="11" fill="#fff" stroke="#14161a" stroke-width="2"/><circle cx="8" cy="13" r="4.5" fill="#14161a"/><circle cx="26" cy="13" r="4.5" fill="#14161a"/></svg>');
const ARROW = raw('<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2 28 28 16 21.5 4 28z"/></svg>');
const LOCK = 70, GUARD = 600, RING = 2 * Math.PI * 46;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export class SnatchUI {
  constructor(root, H) {
    this.H = H; this.name = 'none'; this.seen = {}; this.bubbles = []; this.held = new Map(); this.timers = {}; this.musicOn = true; this.steer = 0;
    this.touch = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
    const el = this.el = document.createElement('div'); el.className = 'sn keep' + (this.touch ? ' touch' : '');
    el.innerHTML = html`
      <div class="sn-rush" aria-hidden="true"></div>
      <div class="sn-hud" data-s="ride" hidden>
        <div class="sn-cash"><small>Banked</small><b data-k="cash">£0</b><p data-k="bagbox"><span>In the bag</span> <b data-k="bag">£0</b> <span data-k="phones"></span></p></div>
        <div class="sn-streak" data-k="streakbox" hidden><b>Yoink streak <em data-k="streak"></em></b><i><u data-k="streakbar"></u></i></div>
        <div class="sn-mid"><div class="sn-clock" data-k="clock" role="timer" aria-live="off">0:00</div>
          <div class="sn-fence" data-k="fence" hidden><i data-k="arrow">${ARROW}</i><span><b>Unlocking 4 U</b><em data-k="dist"></em></span></div></div>
        <div class="sn-heat" data-k="heat"><small data-k="heatword">Wanted</small><div>${[1, 2, 3, 4, 5].map(() => html`<i>${HELMET}</i>`)}</div></div>
        <button class="sn-pause" type="button" tabindex="-1" aria-label="Pause"><i></i><i></i></button>
        <div class="sn-ride"><div class="sn-mph"><b data-k="mph">0</b> mph</div><div class="sn-boost"><small>Boost</small><i><u data-k="boost"></u></i></div></div>
        <div class="sn-target" data-k="target" hidden>${EYES}<span><b data-k="tname"></b><em data-k="trole"></em></span><strong data-k="tvalue"></strong></div>
        <div class="sn-prompt" data-k="prompt" hidden><span class="go"><kbd>Space</kbd> Snatch</span><span class="no">${EYES} They’re looking</span></div>
        <div class="sn-bust" data-k="bust" hidden><b>Getting nicked</b><i><u data-k="bustbar"></u></i><small>Ride! Ride away!</small></div>
      </div>
      <div class="sn-bubbles" aria-hidden="true"></div>
      <div class="sn-touch" data-s="ride" hidden>
        <div class="sn-steer"><div class="sn-stick rest"><i></i><span>Drag to steer</span></div></div>
        <button class="sn-b brake" type="button" tabindex="-1">Brake</button>
        <button class="sn-b boost" type="button" tabindex="-1"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle class="v" cx="50" cy="50" r="46" stroke-dasharray="${RING}"/></svg>Boost</button>
        <button class="sn-b snatch" type="button" tabindex="-1">${EYES}<span class="go">Snatch</span><span class="no">Wait…</span></button>
      </div>
      <div class="sn-banner" role="status"></div>
      <div class="sn-loots" aria-hidden="true"></div>
      <div class="sn-screen sn-title" data-s="title" hidden></div>
      <div class="sn-screen sn-paused" data-s="pause" hidden></div>
      <div class="sn-screen sn-end" data-s="end" hidden></div>
      <div class="sn-flash" aria-hidden="true"></div>`.raw;
    root.append(el);
    this.k = {}; for (const n of el.querySelectorAll('[data-k]')) this.k[n.dataset.k] = n;
    this.q = s => el.querySelector(s); this.stars = [...el.querySelectorAll('.sn-heat i')]; this.ring = this.q('.sn-b .v'); this.sb = this.q('.sn-b.snatch');
    this.controls();
    el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && performance.now() >= (this.guard || 0)) this.act(b.dataset.a, b); });
    // A key still held down from the ride repeats: that must not press a button that has just taken focus
    el.addEventListener('keydown', e => { if ((e.repeat || performance.now() < (this.guard || 0)) && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  act(a, b) {
    const H = this.H;
    if (a === 'start') H.start(); else if (a === 'resume') H.resume(); else if (a === 'title') H.title(); else if (a === 'classic') H.classic();
    else if (a === 'about' || a === 'ride') H.menu(a); else if (a === 'share') this.copy(b);
    else if (a === 'music') { this.musicOn = !!H.music(); this.showMusic(b); }
  }
  showMusic(b) { b.setAttribute('aria-pressed', this.musicOn); b.querySelector('span').textContent = this.musicOn ? 'on' : 'off'; }
  musicButton() { return html`<button type="button" class="sn-music" data-a="music" aria-pressed="${this.musicOn}">♪ Music <span>${this.musicOn ? 'on' : 'off'}</span></button>`; }

  // ---- screens
  screen(name, data = {}) {
    data = data || {};
    this.release(); if (this.going) { this.going = false; this.H.hold('go', false); }
    if (this.el.contains(document.activeElement)) document.activeElement.blur();
    this.name = name; this.guard = 0; clearTimeout(this.timers.focus);
    if (typeof data.music === 'boolean') this.musicOn = data.music;
    if (name === 'title') this.drawTitle(data); else if (name === 'pause') this.drawPause(data); else if (name === 'end') this.drawEnd(data);
    if (name !== 'ride' && name !== 'pause') this.sweep();
    for (const n of this.el.querySelectorAll('[data-s]')) n.hidden = n.dataset.s !== name || (n.classList.contains('sn-touch') && !this.touch);
    this.el.dataset.screen = name;
    if (name === 'ride') { this.last = performance.now(); if (this.touch) { this.going = true; this.H.hold('go', true); } }
    const main = this.q(`[data-s="${name}"] .sn-main`); if (!main) return;
    if (name === 'end') { this.guard = performance.now() + GUARD; this.q('.sn-scroll').scrollTop = 0; }
    if (this.touch) return;
    if (name === 'end') this.timers.focus = setTimeout(() => main.focus({ preventScroll: true }), GUARD); else main.focus({ preventScroll: true });
  }
  sweep() { for (const b of this.bubbles) b.el.remove(); this.bubbles = []; this.q('.sn-loots').textContent = ''; const b = this.q('.sn-banner'); clearTimeout(this.timers.banner); b.className = 'sn-banner'; b.textContent = ''; }

  drawTitle({ best = 0, runs = 0 }) {
    const how = this.touch ? [['Left thumb', 'drag to steer'], ['Snatch', 'when it lights up'], ['Boost', 'hold to leg it']] : [['W', 'pedal'], ['A D', 'steer'], ['Shift', 'boost'], ['Space', 'snatch'], ['S', 'brake'], ['P', 'pause']];
    this.q('.sn-title').innerHTML = html`
      <div class="sn-poster"><p class="met">A Public Information Game, Sort Of</p><h1>Boris<br>Snatches</h1><p class="look">Look Up, London!</p></div>
      <div class="sn-start">
        <button type="button" class="sn-main" data-a="start">Get on your bike</button>
        <p class="sn-best">${best > 0 ? html`Personal best <b>${money(best)}</b>` : html`No criminal record. <b>Yet.</b>`}</p>
        <ul class="sn-how">${how.map(([k, t]) => html`<li><kbd>${k}</kbd> ${t}</li>`)}</ul>
        <p class="sn-brief">${runs > 0 ? tip({ runs }) : 'London is looking at its phone. Help yourself. Flog the lot at Unlocking 4 U. Don’t get nicked.'}</p>
        <nav>${this.musicButton()}<button type="button" data-a="classic">Original Boris Bikes ride</button><button type="button" data-a="ride">Settings</button><button type="button" data-a="about">Credits &amp; licences</button></nav>
        <p class="sn-satire">Satire. Please don’t nick phones.</p>
      </div>`.raw;
  }
  drawPause({ phones = 0, cash = 0 }) {
    this.q('.sn-paused').innerHTML = html`<div class="sn-card" role="dialog" aria-label="Paused"><h2>Tea break</h2>
      <p>${count(phones, 'phone')}, ${money(cash)}. The police are also having one.</p>
      <button type="button" class="sn-main" data-a="resume">Back on the bike</button>
      <div class="sn-two"><button type="button" data-a="start">Start again</button><button type="button" data-a="title">Title</button><button type="button" data-a="ride">Settings</button>${this.musicButton()}</div>
      <p class="tip">${tip({ phones })}</p></div>`.raw;
  }
  drawEnd(R) {
    this.R = R; const r = report(R), best = R.isBest && R.cash > 0, head = String(headline(R));
    this.q('.sn-end').innerHTML = html`<div class="sn-scroll" tabindex="-1"><div class="sn-spread">
      <article class="sn-paper">
        <header><small>Late edition</small><b>The Evening Substandard</b><small>Price: your attention</small></header>
        ${best ? html`<p class="pb">New personal best</p>` : ''}
        <h1 class="${head.length < 32 ? 'short' : ''}">${head}</h1><h2>${strap(R)}</h2>
        <div class="sn-sum"><b>${money(R.cash)}</b><span>${count(R.phones, 'phone')}<br>${best ? 'Your finest work' : 'Best: ' + money(R.best)}</span></div>
        <div class="cols">${story(R).map(p => html`<p>${p}</p>`)}</div>
        <footer><b>Also inside</b>${inside(R).map(t => html`<span>${t}</span>`)}</footer>
      </article>
      <article class="sn-report">
        <header><b>The Metropolitan Pretence</b><small>Incident report ${r.ref}</small></header>
        <div class="sus"><i class="stamp${R.busted ? '' : ' away'}" aria-hidden="true">${R.busted ? 'Nicked' : 'At large'}</i><small>Suspect known as</small><h2>${r.rank.title}</h2><p>${r.rank.note}</p>${r.rank.next ? html`<p class="next">${money(r.rank.next.need)} short of “${r.rank.next.title}”</p>` : ''}</div>
        <dl><div><dt>Scene</dt><dd>${r.scene}</dd></div><div><dt>Outcome</dt><dd>${r.outcome}</dd></div>${r.rows.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>
        ${r.haul.length ? html`<h3>Property involved</h3><ul class="haul">${r.haul.map(x => html`<li><span>${x.n > 1 ? x.n + ' × ' : ''}${x.name}</span><b>${money(x.value)}</b></li>`)}</ul>` : ''}
        <h3>Victim statements</h3>${r.quotes.length ? r.quotes.map(q => html`<blockquote>“${q.text}”<cite>${q.who}. ${q.fate}</cite></blockquote>`) : html`<p>${r.noQuotes}</p>`}
        <h3>Officer’s remarks</h3><p class="hand">${r.remarks}</p>
        <p class="line">Enquiries: please hold. You are number 4,812 in the queue.</p>
      </article>
      <p class="sn-psa"><b>${PSA[0]}</b> ${PSA[1]}</p></div></div>
      <div class="sn-bar"><button type="button" class="sn-main" data-a="start">Replay</button><button type="button" data-a="share" aria-live="polite">Share</button><button type="button" data-a="title">Title</button></div>`.raw;
  }
  async copy(b) {
    const text = share(this.R, location.origin + location.pathname); let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text';
      document.body.append(t); t.select(); t.setSelectionRange(0, text.length); try { ok = document.execCommand('copy'); } catch {} t.remove(); b.focus({ preventScroll: true });
    }
    b.textContent = ok ? 'Copied' : 'Couldn’t copy'; clearTimeout(this.timers.share); this.timers.share = setTimeout(() => { b.textContent = 'Share'; }, 1800);
  }

  // ---- touch
  controls() {
    const H = this.H, layer = this.q('.sn-touch'), zone = this.q('.sn-steer'), stick = this.stick = this.q('.sn-stick'), knob = stick.firstElementChild;
    for (const t of ['touchstart', 'touchmove']) layer.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    this.el.addEventListener('gesturestart', e => e.preventDefault());
    const grip = (el, name, down, move, up) => {
      el.addEventListener('pointerdown', e => { e.preventDefault(); if (this.name !== 'ride' || this.held.has(name) || e.button > 0) return; try { el.setPointerCapture(e.pointerId); } catch {} this.held.set(name, { el, id: e.pointerId, up }); el.classList.add('held'); down(e); });
      if (move) el.addEventListener('pointermove', e => { if (this.held.get(name)?.id === e.pointerId) move(e); });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, e => { if (this.held.get(name)?.id === e.pointerId) this.letGo(name); });
    };
    let x0 = 0; const turn = x => { if (x !== this.steer) { this.steer = x; H.steer(x); } };
    grip(zone, 'steer', e => { const r = zone.getBoundingClientRect(); x0 = e.clientX; stick.classList.remove('rest'); stick.style.transform = `translate(${x0 - r.left}px,${e.clientY - r.top}px)`; knob.style.transform = ''; },
      e => { let d = e.clientX - x0; if (Math.abs(d) > LOCK) { x0 = e.clientX - Math.sign(d) * LOCK; d = Math.sign(d) * LOCK; } knob.style.transform = `translateX(${d * .6}px)`; turn(d / LOCK); },   // past full lock the centre follows the thumb, so turning back answers at once
      () => { stick.classList.add('rest', 'used'); stick.style.transform = knob.style.transform = ''; turn(0); });
    for (const n of ['boost', 'brake']) grip(this.q('.sn-b.' + n), n, () => H.hold(n, true), null, () => H.hold(n, false));
    grip(this.sb, 'snatch', () => H.snatch(), null, () => {});
    const p = this.q('.sn-pause'); p.addEventListener('pointerdown', e => { e.preventDefault(); if (e.button > 0) return; H.pause(); }); p.addEventListener('click', e => { if (!e.detail) H.pause(); });   // on the way down: a second finger makes no click
    addEventListener('blur', () => this.release()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.release(); });
  }
  letGo(name) { const h = this.held.get(name); if (!h) return; this.held.delete(name); h.el.classList.remove('held'); try { h.el.releasePointerCapture(h.id); } catch {} h.up(); }
  release() { for (const n of [...this.held.keys()]) this.letGo(n); }

  // ---- the ride
  set(k, v, f) { if (this.seen[k] !== v) { this.seen[k] = v; f(v); } }
  text(k, v) { this.set(k, v, () => { this.k[k].textContent = v; }); }
  show(k, on) { this.set(k + '?', !!on, () => { this.k[k].hidden = !on; }); }
  tag(k, cls, on) { this.set(k + '.' + cls, !!on, () => this.k[k].classList.toggle(cls, !!on)); }
  fill(k, v) { v = Math.round(clamp(v || 0, 0, 1) * 100) / 100; this.set(k, v, () => { this.k[k].style.transform = `scaleX(${v})`; }); }

  frame(S) {
    if (this.name !== 'ride') return;
    const now = performance.now(), dt = Math.min(100, now - this.last); this.last = now;
    this.text('clock', clock(S.t)); this.tag('clock', 'late', S.t < 30);
    this.text('cash', money(S.cash)); this.text('bag', money(S.bag)); this.text('phones', this.touch ? String(S.phones) : count(S.phones, 'phone')); this.tag('bagbox', 'full', S.bag > 0);
    const heat = clamp(Math.round(S.heat || 0), 0, 5), cool = heat ? Math.round(clamp(S.cool || 0, 0, 1) * 20) / 20 : 0;
    this.set('heat', heat * 100 + cool, () => this.stars.forEach((s, i) => { s.classList.toggle('on', i < heat); s.classList.toggle('cool', i === heat - 1 && cool > 0); s.style.opacity = i === heat - 1 ? 1 - cool * .7 : ''; }));
    this.tag('heat', 'seen', S.seen && heat); this.tag('heat', 'none', !heat);
    this.text('heatword', S.hide ? 'Lying low' : heat && S.seen ? 'They can see you' : cool ? 'Losing them' : heat ? 'Wanted' : 'Not wanted');
    const run = (S.mult || S.streak) > 1; this.show('streakbox', run); if (run) { this.text('streak', S.mult ? `×${S.mult}` : 'x' + S.streak); this.fill('streakbar', S.streakK); }
    if (this.touch) this.set('ring', Math.round(clamp(S.boost || 0, 0, 1) * 50), v => { this.ring.style.strokeDashoffset = RING * (1 - v / 50); });
    else { this.fill('boost', S.boost); this.text('mph', String(Math.round(S.mph || 0))); }
    this.show('bust', S.bust > 0); if (S.bust > 0) this.fill('bustbar', S.bust);
    this.set('rush', Math.round((S.rush || 0) * 12) / 12, v => { this.q('.sn-rush').style.opacity = v; });
    const f = S.fence; this.show('fence', f);
    if (f) { const d = Math.round(f.dist / 5) * 5; this.text('dist', d >= 1000 ? (d / 1000).toFixed(1) + ' km' : d + ' m'); this.set('arrow', Math.round(f.turn * 20) / 20, v => { this.k.arrow.style.transform = `rotate(${v}rad)`; }); }
    const t = S.target; this.show('target', t);
    if (t) { this.text('tname', t.name); this.text('trole', t.alert ? 'Has looked up' : t.role); this.text('tvalue', money(t.value)); this.tag('target', 'alert', t.alert); }
    const st = !t ? '' : t.alert ? 'alert' : t.inReach ? 'ready' : '';
    if (this.touch) this.set('sb', st, () => { this.sb.classList.toggle('ready', st === 'ready'); this.sb.classList.toggle('alert', st === 'alert'); });
    else { this.show('prompt', t?.inReach); this.tag('prompt', 'alert', t?.alert); }
    this.place(dt);
  }

  banner(big, small = '', kind = 'info') {
    const b = this.q('.sn-banner'); clearTimeout(this.timers.banner);
    b.innerHTML = html`<div><b>${big}</b>${small ? html`<span>${small}</span>` : ''}</div>`.raw; b.className = `sn-banner on ${['good', 'bad', 'police', 'info'].includes(kind) ? kind : 'info'}`;
    this.timers.banner = setTimeout(() => { b.className = 'sn-banner'; b.textContent = ''; }, 2200);
  }
  loot({ name, value, mult = 1, x, y }) {
    const box = this.q('.sn-loots'), d = document.createElement('div'), top = innerHeight > 560 ? innerHeight * .28 + 230 : 330;   // rises to just under the banner
    while (box.children.length > 3) box.firstChild.remove();
    d.innerHTML = html`<p><b>+${money(value)}</b>${mult > 1 ? html`<em>x${mult}</em>` : ''}<span>${name}</span></p>`.raw;
    d.style.left = clamp(x, 100, Math.max(100, innerWidth - 100)) + 'px'; d.style.top = clamp(y, top, Math.max(top, innerHeight - 40)) + 'px'; box.append(d); setTimeout(() => d.remove(), 1500);
  }
  /** Whatever anybody was thinking, they have stopped. */
  hush() { for (const b of this.bubbles) if (b.tone === 'thought') b.left = 0; }
  bubble(text, at, ms = 1800, tone = 'shout') {
    if (this.name !== 'ride') return; if (tone === 'thought') this.hush();
    while (this.bubbles.length >= 2) this.bubbles.shift().el.remove(); // one conversation at a time, and one heckler
    const el = document.createElement('div'), p = document.createElement('p'); el.className = 'sn-say ' + (['shout', 'alert', 'police', 'thought'].includes(tone) ? tone : 'shout'); p.textContent = text; el.append(p); el.style.opacity = 0; this.q('.sn-bubbles').append(el);
    this.bubbles.push({ el, at, tone, left: ms, w: el.offsetWidth, h: el.offsetHeight + 12 });
  }
  place(dt) {
    if (!this.bubbles.length) return; const done = [], top = innerHeight > 560 ? 150 : 90; let gone = false;   // below the HUD
    for (const b of this.bubbles) {
      b.left -= dt; if (b.left <= 0) { b.el.remove(); gone = b.dead = true; continue; }
      const q = b.at(); if (!q) { b.el.style.opacity = 0; continue; }
      const s = clamp(q[2] || 1, .8, 1.3), w = b.w * s / 2, h = b.h * s, gap = w + 34 * s + 8, room = d => d > 0 ? q[0] + gap + w < innerWidth - 8 : q[0] - gap - w > 8;
      // Beside the head and away from the rider, so the mark's sign and the flying phone stay in sight. With no room there: a thought goes to the other side, a shout goes over the head
      let side = b.tone === 'thought' || b.tone === 'shout' ? b.side || (q[0] > innerWidth / 2 ? 1 : -1) : 0; if (side && !room(side)) side = b.tone === 'thought' && room(-side) ? -side : 0; if (side) b.side = side; if (side !== b.was) { b.was = side; b.el.classList.toggle('right', side > 0); b.el.classList.toggle('left', side < 0); }
      const x = clamp(q[0] + side * gap, w + 8, Math.max(w + 8, innerWidth - w - 8)); const roof = h + top + (top === 150 ? this.touch ? 78 : x - w < 230 ? 55 : 0 : x - w < 170 ? 60 : 0); /* the streak hangs lower on the left, and on a tall phone the price beside it */ let y = clamp(q[1] + (side ? h * (b.tone === 'thought' ? .95 : .5) : 0), roof, Math.max(roof, innerHeight - 20));
      for (const o of done) if (Math.abs(o.x - x) < o.w + w && y > o.y - o.h && y - h < o.y) y = o.y - o.h - 4 - h > roof - h ? o.y - o.h - 4 : o.y + h + 4;   // one above the other, or below if the HUD is in the way
      done.push({ x, y, w, h }); b.el.style.opacity = y < h ? 0 : 1; b.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(2)}) translate(-50%,-100%)`;
    }
    if (gone) this.bubbles = this.bubbles.filter(b => !b.dead);
  }
  flash(kind) {
    const f = this.q('.sn-flash'), cctv = kind === 'cctv', d = new Date(), z = n => String(n).padStart(2, '0'); clearTimeout(this.timers.flash);
    f.innerHTML = cctv ? html`<i class="white"></i><div class="cam"><b>● REC</b><b>CAM ${z(d.getSeconds() % 48 + 1)}</b><b>${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}</b><b>Smile!</b></div>`.raw : '<i class="blue"></i><i class="red"></i>';
    f.className = 'sn-flash ' + (cctv ? 'cctv' : 'busted'); this.timers.flash = setTimeout(() => { f.className = 'sn-flash'; f.textContent = ''; }, cctv ? 1300 : 1600);
  }
}
