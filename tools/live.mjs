// One warm copy of the game for quick work. Loading London takes over a minute without a graphics card, so keep it open and talk to it.
//   node tools/live.mjs serve [--w 960 --h 600 --quality low]   opens the game and keeps it (run in the background)
//   node tools/live.mjs run script.js [out.png]                 runs the script inside the page (it may await and return), then takes a picture
// /hot/<n>/src/snatch/... serves the snatch code afresh under a new address: import('/hot/7/src/snatch/index.js') swaps it in without loading London again.
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { chromium } from 'playwright-core'; import { open } from './chrome.mjs'; import { serve, ROOT } from './serve.mjs';
const [cmd, ...a] = process.argv.slice(2), f = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, PORT = +(process.env.LIVE || 9333), note = path.join(ROOT, `work/live-${PORT}.json`);
if (cmd === 'serve') {
  const s = await serve(process.env.SITE), front = http.createServer((q, r) => {
    const m = /^\/hot\/\d+\/(src\/snatch\/[\w.-]+)$/.exec(q.url.split('?')[0]);
    if (m) { const file = path.join(ROOT, m[1]); if (!fs.existsSync(file)) { r.writeHead(404); return r.end(); } const css = file.endsWith('.css'); r.writeHead(200, { 'content-type': css ? 'text/css' : 'text/javascript', 'cache-control': 'no-store' }); return r.end(css ? fs.readFileSync(file) : fs.readFileSync(file, 'utf8').replace(/(from\s*|import\()(['"])\.\.\//g, '$1$2/src/')); }
    http.get({ port: s.port, host: '127.0.0.1', path: q.url }, p => { r.writeHead(p.statusCode, p.headers); p.pipe(r); }).on('error', () => r.destroy());
  }); await new Promise(ok => front.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${front.address().port}/index.html${f('query', '')}`;
  const g = await open('about:blank', { w: +f('w', 960), h: +f('h', 600), touch: a.includes('--touch'), args: [`--remote-debugging-port=${PORT}`] }); await g.c.addInitScript(q => { if (!localStorage.getItem('london-bike')) localStorage.setItem('london-bike', JSON.stringify({ quality: q })); window.ERR = []; for (const k of ['error', 'warn']) { const o = console[k]; console[k] = (...x) => { ERR.push(k + ': ' + x.map(String).join(' ').slice(0, 400)); o(...x); }; } addEventListener('error', e => ERR.push('page: ' + e.message)); addEventListener('unhandledrejection', e => ERR.push('promise: ' + (e.reason?.stack || e.reason))); }, f('quality', 'low'));
  const t = Date.now(); await g.p.goto(url); await g.p.waitForFunction(() => window.LDN || document.querySelector('.err'), null, { timeout: 300000 }); fs.mkdirSync(path.dirname(note), { recursive: true }); fs.writeFileSync(note, JSON.stringify({ url, pid: process.pid })); console.log(`ready in ${((Date.now() - t) / 1000).toFixed(0)} s`, url); g.b.on('disconnected', () => process.exit(0));
} else if (cmd === 'run') {
  const b = await chromium.connectOverCDP(`http://localhost:${PORT}`), p = b.contexts()[0].pages().find(q => q.url().includes('index.html')); const code = fs.readFileSync(a[0], 'utf8'), t = Date.now();
  const r = await p.evaluate(c => (0, eval)(`(async () => {${c}\n})()`), code).catch(e => 'THREW ' + e.message); console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1)); if (a[1] && !a[1].startsWith('--')) await p.screenshot({ path: a[1], timeout: 60000 }); const err = await p.evaluate(() => ERR.splice(0)); if (err.length) console.log('SAID', [...new Set(err)].slice(0, 12)); console.log(`${Date.now() - t} ms`); process.exit(0);
}
