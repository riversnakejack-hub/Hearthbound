/**
 * How fast the finished game runs, standing still and in a busy fight, in all three acts. Builds the release into a
 * temporary folder and pretends the processor is 4 and 6 times slower. Run it alone: anything else running spoils it.
 *
 *   node tools/playtest/speed.mjs         frames per second
 *   node tools/playtest/speed.mjs prof    what takes the time
 */
import { chromium } from '@playwright/test';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build, createServer, preview } from 'vite';

const OUT = path.join(tmpdir(), 'hearthbound-speedtest');
// The same window into the game that play.mjs uses, built into a copy of the release
const hook = { name: 'hook', enforce: 'pre', transform(code, id) { if (id.replace(/\\/g, '/').endsWith('/src/render/HearthboundCanvas.tsx')) return code.replace(/function enterArea\([^)]*\) \{/, '$& Object.assign(window as any, { __h: heroState, __m: () => activeArea.mobs, __god: (v: boolean) => { devTuning.godMode = v; } });'); } };
await build({ logLevel: 'error', plugins: [hook], build: { outDir: OUT, emptyOutDir: true, minify: !process.argv.includes('prof') } });
const dev = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, cacheDir: path.join(tmpdir(), 'hearthbound-speedtest-cache') });
const { STARTS, makeStartingSave } = await dev.ssrLoadModule('/src/dev/startingPoints.ts');
const srv = await preview({ logLevel: 'error', build: { outDir: OUT }, preview: { port: 5286, strictPort: true } });
const prof = process.argv.includes('prof');
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', ...(prof ? [] : ['--disable-frame-rate-limit', '--disable-gpu-vsync'])] });
for (const start of ['act1-entry', 'act2-entry', 'act3-entry']) for (const slow of prof ? [4] : [1, 4, 6]) {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const save = makeStartingSave('hearth_warden', 'heroic', STARTS[start]);
  await p.addInitScript((s) => localStorage.setItem('hearthbound.save.v2', s), JSON.stringify(save));
  await p.goto('http://localhost:5286/'); await p.getByRole('button', { name: /Continue/i }).click(); await p.waitForFunction(() => window.__h); await p.waitForTimeout(2500);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  const measure = (sec) => p.evaluate((sec) => new Promise((done) => { const f = []; let last = performance.now(); const end = last + sec * 1000; const step = () => { const n = performance.now(); f.push(n - last); last = n; if (n < end) requestAnimationFrame(step); else { f.sort((a, b) => a - b); done(`${Math.round(f.length / sec)} fps (slowest 1%: ${Math.round(f[Math.floor(f.length * 0.99)])} ms)`); } }; requestAnimationFrame(step); }), sec);
  const calm = await measure(4);
  const n = await p.evaluate(() => { __god(true); const ms = __m().filter((m) => m.alive && !m.isDummy); let best = ms[0], n = 0; for (const m of ms) { const c = ms.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) < 420).length; if (c > n) { n = c; best = m; } } __h.x = best.x; __h.y = best.y + 20; for (const m of ms) if (Math.hypot(m.x - best.x, m.y - best.y) < 420) { m.hp = m.maxHp = 1e7; m.aggroTimer = 99; } return n; });
  const keys = ['1', '2', '3', '5', '6', 'Space', '2', '1']; let i = 0; const press = setInterval(() => p.keyboard.press(keys[i++ % keys.length]).catch(() => {}), 260);
  if (prof) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  const busy = await measure(8); clearInterval(press);
  console.log(`${start} cpu ${slow}x slower · standing ${calm} · fight with ${n} foes ${busy}`, errs.slice(0, 2).join());
  if (prof) { const { profile } = await cdp.send('Profiler.stop'); const self = new Map(); const by = new Map(profile.nodes.map((x) => [x.id, x])); profile.samples.forEach((id, k) => { const c = by.get(id).callFrame, nm = `${c.functionName || '(anon)'} ${c.url.split('/').pop()}:${c.lineNumber}:${c.columnNumber}`; self.set(nm, (self.get(nm) ?? 0) + profile.timeDeltas[k] / 1000); }); console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${(v / 8).toFixed(1).padStart(7)} ms/s ${k}`).join('\n')); }
  await p.close();
}
await b.close(); await dev.close(); await srv.close?.(); process.exit(0);
