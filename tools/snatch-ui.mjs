// Shoots every Snatch screen at three sizes (and the tight ones on two small phones) into work/ui/, looks for overlap and clipping, and tries the touch controls with real fingers.
// node tools/snatch-ui.mjs [part of a shot's name]
import fs from 'node:fs'; import { open } from './chrome.mjs'; import { serve, ROOT } from './serve.mjs';
const only = process.argv[2] || '', out = ROOT + '/work/ui'; fs.mkdirSync(out, { recursive: true });
const SIZES = [['desk', 1280, 800, false], ['tall', 390, 844, true], ['wide', 844, 390, true]];
const SHOTS = [['title', 'new'], ['title', 'back'], ['ride', 'busy'], ['ride', 'calm'], ['ride', 'alert'], ['ride', 'nicked'], ['ride', 'pops'], ['ride', 'cctv'], ['ride', 'busted'], ['pause', ''], ...['fair', 'busted', 'idle', 'clumsy', 'tiny', 'huge'].map(c => ['end', c])];
const SMALL = [['small', 360, 640, true], ['low', 667, 375, true]], TIGHT = [['title', 'back'], ['ride', 'nicked'], ['pause', ''], ['end', 'busted']];
const srv = await serve(), url = `http://127.0.0.1:${srv.port}/tools/snatch-ui.html`, fails = [], notes = []; let passed = 0;
const ok = (c, what) => { if (c) passed++; else fails.push(what); };
const { b, close } = await open('about:blank');
const page = async (w, h, touch, q, more = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch, ...more }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) p.errs.push(m.text()); }); await p.goto(url + q, { waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.ready', null, { timeout: 20000 }); return p; };
// In the page: small text, things off the screen, and HUD parts on top of each other
const audit = () => { const bad = [], W = innerWidth, H = innerHeight, vis = e => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; }, ui = document.querySelector('.sn');
  for (const e of ui.querySelectorAll('*')) { if (!vis(e) || e.closest('svg')) continue; if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const f = parseFloat(getComputedStyle(e).fontSize), r = e.getBoundingClientRect(); if (f < 12) bad.push(`${f}px text: ${e.textContent.slice(0, 30)}`); if (r.left < -1 || r.right > W + 1 || (!e.closest('.sn-scroll,.sn-paused') && (r.top < -1 || r.bottom > H + 1))) bad.push(`off screen: ${e.className || e.tagName} ${e.textContent.slice(0, 30)}`); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') bad.push(`spills: ${e.className || e.tagName} ${e.textContent.slice(0, 30)}`); } }
  if (ui.dataset.screen === 'ride') { const L = [...ui.querySelectorAll('.sn-cash,.sn-streak,.sn-clock,.sn-fence,.sn-heat,.sn-pause,.sn-ride,.sn-target,.sn-prompt,.sn-bust,.sn-b,.sn-stick'), ...document.querySelectorAll('.mini,.plate')].filter(vis).map(e => [e.className, e.getBoundingClientRect()]); L.forEach(([a, r], i) => L.slice(i + 1).forEach(([c, q]) => { const x = Math.min(r.right, q.right) - Math.max(r.left, q.left), y = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (x > 2 && y > 2) bad.push(`overlap: ${a} / ${c}`); })); }
  return bad; };
async function shoot([size, w, h, touch], [s, c]) {
  const name = [s, c, size].filter(Boolean).join('-'); if (!name.includes(only)) return; const p = await page(w, h, touch, `?s=${s}&c=${c}${touch ? '&touch' : ''}`);
  await p.waitForTimeout(c === 'cctv' ? 350 : 450); await p.screenshot({ path: `${out}/${name}.png` }); for (const x of await p.evaluate(audit)) fails.push(`${name}: ${x}`);
  if (s === 'end' && ['fair', 'huge'].includes(c)) { await p.evaluate(() => { const e = document.querySelector('.sn-scroll'); e.scrollTop = e.scrollHeight; }); await p.waitForTimeout(80); await p.screenshot({ path: `${out}/${name}-low.png` }); }
  for (const e of p.errs) fails.push(`${name}: ${e}`); passed++; await p.context().close();
}
async function fingers([size, w, h]) {
  const p = await page(w, h, true, '?s=ride&c=busy'), cdp = await p.context().newCDPSession(p), T = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) });
  const at = async s => { const r = await p.locator(s).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; }, log = () => p.evaluate(() => log.splice(0)), J = JSON.stringify, tag = s => `touch ${size}: ${s}`, has = (l, x) => l.some(e => J(e) === J(x));
  const S = await at('.sn-b.snatch'), B = await at('.sn-b.boost'), K = await at('.sn-b.brake'), y = h * .7, L = [1, 90, y]; let l = await log(); ok(has(l, ['hold', 'go', true]), tag('go held at the start'));
  await T('touchStart', L); await T('touchMove', [1, 125, y]); l = await log(); ok(has(l, ['steer', .5]), tag('steers half ' + J(l)));
  await T('touchStart', [1, 125, y], [2, ...S]); l = await log(); ok(has(l, ['snatch']) && !has(l, ['steer', 0]), tag('snatch while steering ' + J(l)));
  await T('touchMove', [1, 160, y], [2, ...S]); l = await log(); ok(has(l, ['steer', 1]), tag('still steers with snatch down ' + J(l)));
  await p.screenshot({ path: `${out}/held-${size}.png` });
  await T('touchMove', [1, 160, y]); /* a finger missing from a move has been lifted */ await T('touchStart', [1, 160, y], [3, ...B]); l = await log(); ok(has(l, ['hold', 'boost', true]) && !has(l, ['steer', 0]), tag('boost while steering ' + J(l)));
  await T('touchCancel'); l = await log(); ok(has(l, ['steer', 0]) && has(l, ['hold', 'boost', false]), tag('cancel lets go ' + J(l)));
  await T('touchStart', L); await T('touchMove', [1, 20, y]); await T('touchStart', [1, 20, y], [2, ...K]); l = await log(); ok(has(l, ['steer', -1]) && has(l, ['hold', 'brake', true]), tag('left and brake ' + J(l)));
  await p.evaluate(() => ui.screen('end', runs.fair)); l = await log(); ok(has(l, ['steer', 0]) && has(l, ['hold', 'brake', false]) && has(l, ['hold', 'go', false]), tag('screen change lets go ' + J(l)));
  await T('touchMove', [1, 60, y], [2, ...K]); await T('touchEnd'); l = await log(); ok(!l.length, tag('nothing after the screen change ' + J(l)));
  await p.waitForTimeout(650); await p.evaluate(() => ui.screen('ride')); await log(); const P = await at('.sn-pause'); await T('touchStart', L); await T('touchStart', L, [2, ...P]); l = await log(); ok(has(l, ['pause']) && has(l, ['hold', 'go', false]), tag('pause with a thumb down ' + J(l))); await T('touchEnd');
  ok(await p.evaluate(() => scrollX === 0 && scrollY === 0 && visualViewport.scale === 1), tag('no scroll or zoom'));
  await p.evaluate(() => ui.screen('title', {})); await log(); const G = await at('.sn-title .sn-main'); await p.touchscreen.tap(...G); l = await log(); ok(has(l, ['start']) && has(l, ['hold', 'go', true]), tag('one tap starts ' + J(l)));
  // the front page scrolls under a finger, and its buttons stay put
  const guard = await p.evaluate(() => { ui.screen('end', runs.fair); const g = ui.guard - performance.now(); ui.guard += 5000; return g; }); ok(guard > 550 && guard <= 600, tag('guard is ' + guard)); await p.touchscreen.tap(...await at('.sn-end .sn-main')); ok(!has(await log(), ['start']), tag('a mashed thumb does not replay')); await p.evaluate(() => { ui.guard = 0; });
  await T('touchStart', [1, w / 2, h * .7]); for (let i = 1; i < 9; i++) await T('touchMove', [1, w / 2, h * .7 - i * 25]); await T('touchEnd'); await p.waitForTimeout(150); ok(await p.evaluate(() => document.querySelector('.sn-scroll').scrollTop > 60), tag('front page scrolls'));
  await p.touchscreen.tap(...await at('.sn-end .sn-main')); ok(has(await log(), ['start']), tag('replay')); for (const e of p.errs) fails.push(tag(e)); await p.context().close();
}
async function keys() {
  const p = await page(1280, 800, false, '?s=title', { permissions: ['clipboard-read', 'clipboard-write'] }), log = () => p.evaluate(() => log.splice(0)), n = l => l.filter(e => e[0] === 'start').length;
  await p.keyboard.press('Enter'); ok(n(await log()) === 1, 'keys: Enter starts'); await p.keyboard.press('Space'); await p.keyboard.press('Enter'); ok(n(await log()) === 0, 'keys: nothing hidden is pressed in the ride');
  await p.evaluate(() => ui.screen('title', {})); await p.keyboard.press('Space'); ok(n(await log()) === 1, 'keys: Space starts');
  await p.keyboard.down('Space'); await p.evaluate(() => ui.screen('end', runs.fair)); for (let i = 0; i < 8; i++) { await p.waitForTimeout(110); await p.keyboard.down('Space'); } await p.keyboard.up('Space'); ok(n(await log()) === 0, 'keys: Space held from the ride does not replay');
  await p.click('[data-a=share]'); await p.waitForFunction(() => document.querySelector('.sn-end [data-a=share]').textContent === 'Copied', null, { timeout: 2000 }).catch(() => {}); const t = await p.evaluate(() => navigator.clipboard.readText()); ok(/BORIS SNATCHES/.test(t) && /£5,240/.test(t), 'keys: share copies'); notes.push(t);
  await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(); window.did = 0; document.addEventListener('copy', () => window.did++); }); await p.click('[data-a=share]'); await p.waitForTimeout(50); ok(await p.evaluate(() => window.did === 1 && document.querySelector('.sn-end [data-a=share]').textContent === 'Copied'), 'keys: share without a clipboard');
  await p.evaluate(() => ui.screen('end', runs.fair)); await p.waitForTimeout(700); await p.keyboard.press('Space'); ok(n(await log()) === 1, 'keys: Space replays after the guard');
  const r = await p.evaluate(() => { const evil = '<img src=x onerror="window.pwned=1">', R = { ...runs.busted, by: evil, street: evil, quotes: [evil], haul: [{ name: evil, value: 1, n: 1 }], biggest: { name: evil, value: 1 } }; ui.screen('end', R); const imgs = document.querySelectorAll('.sn img').length, same = JSON.stringify([copy.headline(R), copy.story(R), copy.report(R)]) === JSON.stringify([copy.headline(R), copy.story(R), copy.report(R)]);
    ui.screen('ride'); for (let i = 0; i < 9; i++) ui.bubble(evil, () => [300, 300, 1], 5000); ui.banner(evil, evil, 'bad'); ui.loot({ name: evil, value: 1, x: 300, y: 300 }); const bubbles = document.querySelectorAll('.sn-say').length, i2 = document.querySelectorAll('.sn img').length; ui.screen('end', runs.fair); ui.screen('ride'); ui.frame(S);
    let writes = 0; const mo = new MutationObserver(m => writes += m.length); mo.observe(document.querySelector('.sn-hud'), { subtree: true, childList: true, attributes: true, characterData: true }); const t = performance.now(); for (let i = 0; i < 2000; i++) ui.frame(S); const ms = (performance.now() - t) / 2000; writes += mo.takeRecords().length; mo.disconnect(); return { imgs, i2, same, bubbles, writes, ms }; });
  ok(!r.imgs && !r.i2, 'text is escaped'); ok(r.same, 'copy is stable'); ok(r.bubbles === 5, 'five bubbles at most, had ' + r.bubbles); ok(r.writes === 0, 'an unchanged frame writes nothing, wrote ' + r.writes); notes.push(`frame ${(r.ms * 1000).toFixed(1)} us`);
  notes.push(await p.evaluate(() => { const o = []; for (const [k, R] of Object.entries(runs)) { const s = new Set(); for (let i = 0; i < 40; i++) s.add(copy.headline({ ...R, secs: R.secs + i })); o.push(k + ': ' + [...s].join(' | ')); } return o.join('\n'); })); for (const e of p.errs) fails.push('keys: ' + e); await p.context().close();
}
const jobs = SIZES.flatMap(z => SHOTS.map(s => () => shoot(z, s))); jobs.push(...SMALL.flatMap(z => TIGHT.map(s => () => shoot(z, s)))); if (!only) jobs.unshift(keys, () => fingers(SIZES[1]), () => fingers(SIZES[2]));
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) { const j = jobs.shift(); await j().catch(e => fails.push('broke: ' + e.message.slice(0, 300))); } }));
console.log(notes.join('\n')); console.log(`${passed} passed, ${fails.length} failed`); for (const f of new Set(fails)) console.log(' - ' + f); await close(); srv.close(); process.exit(fails.length ? 1 : 0);
