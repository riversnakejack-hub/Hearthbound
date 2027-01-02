/**
 * One play-test tool for the whole game. See .claude/skills/game-testing/SKILL.md.
 *   node tools/playtest/play.mjs boss=king hero=warden,knight tier=heroic skill=good runs=3
 * Options: boss hero tier skill (lists, or "all") · heals · wear=song:long_night,none · runs · speed · level · gear=none · stand · watch · shots=4 · pages=2
 * scroll=full_house+thin_glass plays that boss's whole dungeon as a map scroll with those rules, small foes and all
 * Plays in a browser of its own, so no save of yours is ever touched.
 */
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { fightBoss, SKILLS } from './player.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return i < 0 ? [a, '1'] : [a.slice(0, i), a.slice(i + 1)]; }));
const pick = (name, all, fallback) => {
  const list = !opt[name] ? fallback : opt[name] === 'all' ? all : opt[name].split(',');
  for (const x of list) if (!all.includes(x)) throw new Error(`${name}=${x}? Choose from: ${all.join(', ')}`);
  return list;
};
/** Lets the test player see what is going on. Only ever added here, never to the game itself. */
const eyes = {
  name: 'playtest-eyes',
  enforce: 'pre',
  transform(code, id) {
    if (!/HearthboundCanvas\.tsx$/.test(id.split('?')[0])) return null;
    const enter = /function enterArea\([^)]*\) \{/, hurt = /(function damageHero\(\s*rawAmount: number,\s*sourceName: string,[\s\S]*?\n      \) \{)/;
    if (!enter.test(code) || !hurt.test(code)) throw new Error('play test: enterArea or damageHero has moved, fix tools/playtest/play.mjs');
    return code
      .replace('fightMeter.hurt(amount);', '$& (window as any).__hb?.blows?.push([sourceName, Math.round((100 * amount) / stats.maxHp)]);')
      .replace(hurt, `$1 const b = (window as any).__hb; if (b) { const list = (b.hits ??= []); list.push([sourceName, heroState.hp]); if (list.length === 1) queueMicrotask(() => { b.hits = []; list.forEach(([why, from]: [string, number], i: number) => { const lost = from - (list[i + 1]?.[1] ?? heroState.hp); if (lost > 0) b.onHurt?.(why, lost); }); }); }`)
      .replace(enter, `$& (window as any).__hb ??= { hero: heroState, rpg, enter: enterArea, scroll: (dungeon: any, rules: any) => { rpg.mapScrolls = { held: [{ id: 1, dungeon, rules, reward: { kind: 'keepsakes' } }], seq: 1, done: 0, inked: [] }; startMapScroll(1); }, mobs: () => activeArea.mobs, area: () => currentArea, time: () => elapsed, maxHp: () => getStats().maxHp, classId: () => rpg.classId, telegraphs: () => telegraphs, waves: () => shockwaves, shots: () => projectiles.filter((p: any) => p.targetHero), puddles: () => puddles, traps: () => activeArea.sporeTraps, rocks: () => getFightRoom().rocks, bounds: () => getFightRoom().bounds, act3Fight: (kind: string) => (act3Fights as any).fights[kind], raid: () => raidMoves as any, ticker: pixiApp.ticker, chests: () => activeArea.chests, quest: getQuestState };`);
  },
};
const server = await createServer({ root: ROOT, cacheDir: path.join(tmpdir(), 'hearthbound-playtest-cache'), logLevel: 'error', plugins: [eyes], server: { port: Number(opt.port ?? 5286), strictPort: true, hmr: false, watch: null } });
await server.listen();
// Bosses, usual levels and ready-made heroes are the same ones a person gets with ?preset=
const { BOSS_STARTS, FLOOR_STARTS, GIANT_STARTS, HEROES, TIERS, dressUp, makeStartingSave } = await server.ssrLoadModule('/src/dev/startingPoints.ts');
const FIGHTS = { ...BOSS_STARTS, ...FLOOR_STARTS, ...GIANT_STARTS };
const bosses = opt.boss === 'floors' ? Object.keys(FLOOR_STARTS) : opt.boss === 'giants' ? Object.keys(GIANT_STARTS) : opt.boss === 'all' ? Object.keys(BOSS_STARTS) : pick('boss', Object.keys(FIGHTS), ['king']);
/** What to change about the gear, one row each: see dressUp. */
const outfits = (opt.wear ?? 'none').split(',');
const heroes = pick('hero', Object.keys(HEROES), Object.keys(HEROES));
const tiers = pick('tier', TIERS, ['cozy']);
const skills = pick('skill', Object.keys(SKILLS), ['average']);
const runs = Number(opt.runs ?? 1);
const speed = Number(opt.speed ?? (opt.watch ? 1 : 2));

const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chromium', headless: !opt.watch, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const errors = new Set();
const shots = path.join(tmpdir(), 'hearthbound-playtest');
mkdirSync(shots, { recursive: true });

/** Opens the game as a hero of that level, with ordinary rares on and every talent point and spell form used. */
export async function openHero(classId, tier, level, act, gearLevel, wear = 'none', giantsBeaten = 0) {
  const save = makeStartingSave(classId, tier, { act, level, gearLevel, giantsBeaten }, opt.gear !== 'none');
  if (wear !== 'none' && !dressUp(save, wear)) return null;
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  page.on('pageerror', (e) => errors.add(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.add(m.text()));
  await page.addInitScript((s) => { if (!localStorage.getItem('hearthbound.save.v2')) localStorage.setItem('hearthbound.save.v2', s); }, JSON.stringify(save));
  await page.goto(url);
  await page.getByRole('button', { name: /Continue/i }).click();
  await page.waitForFunction(() => window.__hb, null, { timeout: 40000 });
  await page.evaluate((speed) => { window.__hb.ticker.speed = speed; }, speed);
  await page.waitForTimeout(400);
  return page;
}

const rows = [];
async function play(boss, hero, tier, skill, wear, run) {
  const { area, boss: kind, act, level: usual, gearLevel, giantsBeaten } = FIGHTS[boss];
  const level = Number(opt.level ?? usual);
  const page = await openHero(HEROES[hero], tier, level, act, gearLevel, wear, giantsBeaten).catch((e) => console.log(`!! ${boss} ${hero} ${tier}: ${String(e.message).split('\n')[0]}`));
  // A rare belongs to one class, so the other two have nothing to try
  if (!page) return;
  try {
    await page.evaluate(([area, rules]) => { const { hero, enter, scroll, maxHp } = window.__hb; if (rules) scroll(area, rules); else enter(area, 400, 560, { silent: true }); hero.hp = maxHp(); hero.flaskCharges = 3; }, [area, opt.scroll?.split('+')]);
    await page.waitForTimeout(300);
    const fight = page.evaluate(fightBoss, { kind, skill: SKILLS[skill], stand: Boolean(opt.stand), isFloor: boss in FLOOR_STARTS, isGiant: boss in GIANT_STARTS, isScroll: Boolean(opt.scroll), heals: Boolean(opt.heals), maxSec: Number(opt.max ?? 240) });
    for (let i = 0; i < Number(opt.shots ?? 0); i++) { await page.waitForTimeout(2500); await page.screenshot({ path: path.join(shots, `${boss}-${hero}-${tier}-${i}.png`) }); }
    const r = await fight;
    rows.push({ boss, hero, tier, skill, wear, level, ...r });
    if (r.error) console.log('!!', r.error);
    if (r.heals) {
      const code = (await page.evaluate(() => fetch('/src/render/HearthboundCanvas.tsx').then((x) => x.text()))).split('\n');
      console.log('healed', boss, hero, tier);
      for (const [line, n] of Object.entries(r.heals).sort((a, b) => b[1] - a[1]).slice(0, 7)) console.log(`   ${String(Math.round(n * 100)).padStart(4)}%  ${(code[line - 2] ?? '').trim().slice(0, 70)} → ${(code[line - 1] ?? '').trim().slice(0, 80)}`);
    }
    if (opt.live) console.log('·', boss, hero, tier, wear === 'none' ? '' : wear, r.won ? 'won' : 'lost', r.sec, 's, low', Math.round(r.low * 100) + '%');
    if (opt.watch) await page.waitForTimeout(2500);
  } catch (e) { console.log(`!! ${boss} ${hero} ${tier} ${skill} #${run}: ${String(e.message).split('\n')[0]}`); }
  await page.close();
}

const jobs = bosses.flatMap((b) => heroes.flatMap((h) => tiers.flatMap((t) => skills.flatMap((s) => outfits.flatMap((w) => Array.from({ length: runs }, (_, i) => [b, h, t, s, w, i]))))));
await Promise.all(Array.from({ length: Number(opt.pages ?? (opt.watch ? 1 : 2)) }, async () => { while (jobs.length) await play(...jobs.shift()); }));

const avg = (list, f) => list.reduce((n, x) => n + f(x), 0) / Math.max(1, list.length);
console.log('boss       hero   tier       skill    won   sec  low  flasks  what hurt (share of full health per fight)');
const groups = new Map();
for (const r of rows.filter((x) => !x.error)) { const k = [r.boss, r.hero, r.tier, r.skill, r.wear].join(); groups.set(k, [...(groups.get(k) ?? []), r]); }
const order = (k) => { const [b, h, t, s] = k.split(','); return [Object.keys(FIGHTS).indexOf(b), TIERS.indexOf(t), Object.keys(SKILLS).indexOf(s), Object.keys(HEROES).indexOf(h)].map((n) => String(n).padStart(2, '0')).join(''); };
for (const k of [...groups.keys()].sort((a, b) => order(a).localeCompare(order(b)))) {
  const list = groups.get(k), [b, h, t, s, w] = k.split(',');
  const hurt = {};
  for (const r of list) for (const [why, n] of Object.entries(r.hurt)) hurt[why] = (hurt[why] ?? 0) + n / list.length;
  const top = Object.entries(hurt).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([why, n]) => `${why.replace(/^\S+ (?=Captain|The L|Tide|Old|Mar|Bell)/, '')} ${Math.round(n * 100)}%`).join(', ');
  const lost = list.filter((r) => !r.won);
  const ends = lost.filter((r) => r.fell && r.lastBlows.length).map((r) => r.lastBlows.map(([why, n]) => `${why.replace(/^\S+ (?=Captain|The L|Tide|Old|Mar|Bell)/, '')} ${n}%`).join(' + '));
  console.log(`${b.padEnd(10)} ${h.padEnd(6)} ${t.padEnd(10)} ${s.padEnd(8)} ${`${list.length - lost.length}/${list.length}`.padEnd(5)} ${String(Math.round(avg(list, (r) => r.sec))).padStart(3)} ${String(Math.round(avg(list, (r) => r.low) * 100)).padStart(3)}%  ${avg(list, (r) => r.flasks).toFixed(1)}    ${w === 'none' ? '' : `[${w}] `}${top}${lost.length ? `  [lost with boss at ${lost.map((r) => `${Math.round(r.bossLow * 100)}%${r.fell ? '' : ' (time up)'}`).join(', ')}]` : ''}${ends.length ? `\n${' '.repeat(12)}last blows: ${ends.join(' | ')}` : ''}`);
}
console.log(`game ran at ${avg(rows, (r) => r.pace ?? 0).toFixed(1)}x · errors: ${errors.size ? [...errors].slice(0, 6).join(' | ') : 'none'}${opt.shots ? ` · pictures in ${shots}` : ''}`);
await browser.close();
await server.close();
process.exit(0);
