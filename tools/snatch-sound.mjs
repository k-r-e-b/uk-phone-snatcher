// Renders every sound of the Snatch Edition offline in Chrome, measures it, and draws it: node tools/snatch-sound.mjs [quick]
// Pictures go to work/sound/. tools/snatch-sound.html on a dev server is a page to listen on.
import fs from 'node:fs'; import { open } from './chrome.mjs'; import { serve, ROOT } from './serve.mjs';
const quick = process.argv.includes('quick'), bad = [], must = (ok, what) => { if (!ok) { bad.push(what); console.log('  FAIL ' + what); } }, dir = ROOT + '/work/sound'; fs.mkdirSync(dir, { recursive: true });
const s = await serve(), v = await open(`http://127.0.0.1:${s.port}/tools/snatch-sound.html`, { w: 900, h: 500 }), run = (f, ...a) => v.p.evaluate(([f, a]) => window[f](...a), [f, a]), n = (x, d = 3) => typeof x === 'number' ? +x.toFixed(d) : x, show = (t, o) => console.log(t.padEnd(16), JSON.stringify(o, (k, x) => n(x, 4)));
const save = async name => fs.writeFileSync(`${dir}/${name}.png`, Buffer.from(await run('png'), 'base64'));
try {
  await v.p.waitForFunction('window.ready', null, { timeout: 15000 }); const names = await v.p.evaluate('NAMES');
  const quiet = await run('silent'); show('before open', quiet); must(!quiet.made && !quiet.live && quiet.off === false && quiet.on === true, 'nothing before open()');
  const odd = await run('odd'); show('unknown names', odd); must(odd.live === 0 && odd.peak === 0, 'unknown names ignored');
  const list = []; for (const k of names) if (k === 'yoink') for (let i = 1; i < 6; i++) list.push([k, { mult: i }]); else if (k === 'star') for (let i = 1; i < 6; i++) list.push([k, { n: i }]); else list.push([k, {}]); for (const p of [.7, 1, 1.4, 1.9]) list.push(['oi', { pitch: p }]);
  console.log('sound        peak   rms    start ms  length ms  centroid Hz  dc        end step'); const got = {};
  for (const [k, o] of list) { const m = await run('one', k, o), id = k + (o.mult || o.n || o.pitch || ''); got[id] = m; console.log(id.padEnd(12), n(m.peak).toFixed(3), ' ' + n(m.rms).toFixed(3), String(n(m.start, 1)).padStart(8), String(Math.round(m.dur)).padStart(10), String(Math.round(m.centroid)).padStart(11), '  ' + m.dc.toExponential(1), ' ' + m.jump.toExponential(1)); must(!m.nan, id + ' NaN'); must(m.peak <= 1, id + ' clips'); must(m.peak > .05, id + ' silent'); must(Math.abs(m.dc) < .005, id + ' DC'); must(m.jump < .01, id + ' clicks at the end'); must(m.start < 15, id + ' late'); }
  for (let i = 1; i < 6; i++) { must(got['yoink' + i].dur < 700, `yoink${i} too long`); if (i > 1) must(got['yoink' + i].centroid > got['yoink' + (i - 1)].centroid, `yoink${i} not brighter`); } await save('effects');
  const w = await run('sirenTest'); show('siren', w); must(w.tones.length >= 9 && w.tones.slice(1, -1).every(x => { const [f, d] = x.split(' ').map(parseFloat); return (Math.abs(f - 440) < 15 || Math.abs(f - 585) < 15) && Math.abs(d - .5) < .11; }), 'siren tones'); must(w.leftFirst > 2 && w.rightThen > 2, 'siren pan'); must(w.after < 1e-4 && w.gone, 'siren goes away'); must(w.jump < .05, 'siren clicks'); must(w.peak < got.yoink1.peak * .6, 'siren too loud');
  const l = await run('sirenLeft'); show('siren, no update', l); must(l.later < l.during * .01, 'siren stops without update');
  const tune = {}; for (const [k, sec, st] of [['calm', 119, { heat: 0, streak: 0 }], ['streak 9', 32, { heat: 0, streak: 9 }], ['heat 5', 32, { heat: 5, streak: 0 }], ['title', 32, { riding: false }]]) { const m = tune[k] = await run('musicTest', sec, st, 'music ' + k); show('music ' + k, m); must(m.peak <= 1 && !m.nan, k + ' clips'); must(m.min > .005, k + ' has a dead bar'); } must(tune.calm.loop < .06, 'music loops cleanly'); must(tune.calm.half > .06, 'music repeats too early'); must(tune['streak 9'].centroid > tune.calm.centroid, 'streak opens music');
  const o = await run('over'); show('yoink on music', o); must(o.db > 6, 'yoink above the music');
  const g = await run('gapTest'); show('5 s gap', g); must(g.first <= g.most && g.first < 40 && g.hush < .001 && g.back > .01, 'gap handled');
  const a = await run('asleep'); show('asleep', a); must(a.voices < 40, 'asleep backlog'); const c = await run('crowd'); show('everything', c); must(c.peak <= 1 && !c.nan && c.most <= 14, 'crowd');
  await save('siren-music');
  if (!quick) { const t = await run('long', 600); show('10 minutes', t); must(t.at.length >= 9 && t.most < 900 && !t.nan && t.peak <= 1 && Math.max(...t.at.slice(-3)) < t.most, 'nodes bounded'); must(t.end < 400, 'nodes left over'); }
  must(!v.errors.length, 'page errors: ' + v.errors.slice(0, 3).join(' | '));
} finally { await v.close(); s.close(); }
console.log(bad.length ? `${bad.length} FAILED` : 'all good'); process.exitCode = bad.length ? 1 : 0;
