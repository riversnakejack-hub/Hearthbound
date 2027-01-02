/**
 * For small checks of your own: starts a hero in a browser of its own and hands you the inside of the game.
 *
 *   import { start, at, prompt, errs, b } from './tools/playtest/lab.mjs';   // in a file qa-something.mjs, which git ignores in a work copy
 *   const p = await start('ironbark_knight', { activeAct: 2, level: 15, hearthDust: 300 });
 *   await at(p, 900, 1400); console.log(await prompt(p)); await p.evaluate(() => __hit(__m()[0], 9999, false)); await b.close();
 *
 * The second argument is laid over a new hero's save (`PersistentRpgState`). No real save is touched.
 * The address comes from port=… on the command line (5287 when left out). Leave the source alone while a check runs: the page reloads.
 * If a hook is missing after a change in HearthboundCanvas.tsx, `start` says so.
 */
import { tmpdir } from 'node:os';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const port = process.argv.find((a) => a.startsWith('port='))?.slice(5) ?? 5287;
const vite = await createServer({ cacheDir: `${tmpdir()}/playtest-lab`, logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false } });
/** Any module of `src/sim` or `src/data`, for coordinates and lists: `await source('/src/sim/actHomes.ts')`. */
export const source = (path) => vite.ssrLoadModule(path);
const { createDefaultSaveState } = await source('/src/sim/save.ts');

/** Errors from every page. Print them at the end. */
export const errs = [];
// The full browser draws on the graphics card. Without it everything takes five times as long
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] });
export const b = { close: () => Promise.all([browser.close(), vite.close()]) };

const HOOKS = `$& Object.assign(window, {
  __h: heroState, __rpg: rpg, __m: () => activeArea.mobs, __a: () => currentArea, __enter: enterArea, __act: travelToAct,
  __god: (v) => { devTuning.godMode = v; }, __fall: (n) => damageHero(n, 'test'), __hit: applyDamageToMob, __cast: castSpell,
  __loot: spawnGroundLoot, __job: countJob, __quests: quests, __favors: favors, __fishing: fishing, __pets: pets,
  __tele: () => telegraphs, __max: () => getStats().maxHp });`;

export async function start(classId, over = {}) {
  const p = await browser.newPage({ viewport: { width: 1500, height: 950 } });
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.route(/HearthboundCanvas\.tsx/, async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace(/function enterArea\([^)]*\) \{/, HOOKS) });
  });
  const base = createDefaultSaveState();
  const save = { ...base, classId, hints: { ...base.hints, on: false }, ...over };
  await p.addInitScript((x) => localStorage.getItem('hearthbound.save.v2') ?? localStorage.setItem('hearthbound.save.v2', x), JSON.stringify(save));
  await p.goto(`http://localhost:${port}/`);
  await p.getByRole('button', { name: /Continue/i }).click();
  await p.waitForFunction(() => window.__h, null, { timeout: 30000 }).catch(() => {
    throw new Error(`The hooks did not load: ${errs[0] ?? 'is a name in HOOKS gone from HearthboundCanvas.tsx?'}`);
  });
  await p.waitForTimeout(900);
  return p;
}

export const at = (p, x, y) => p.evaluate(([x, y]) => Object.assign(__h, { x, y, moveTarget: null }), [x, y]);

/** What E would do right now. */
export async function prompt(p) {
  await p.waitForTimeout(250);
  return p.evaluate(() => document.querySelector('.hb-interact-pill')?.innerText.replace(/\n/g, ' | ') ?? '');
}
