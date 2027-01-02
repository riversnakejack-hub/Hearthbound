/**
 * One play-test tool for the whole game. See .claude/skills/game-testing/SKILL.md.
 *   node tools/playtest/play.mjs boss=king hero=warden,knight tier=heroic skill=good runs=3
 * Options: boss hero tier skill (lists, or "all") · runs · speed · level · gear=none · stand · watch · shots=4 · pages=2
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
/** area, kind, act, and the level a hero usually has there */
const BOSSES = {
  bear: ['mossy_burrow', 'grumble_bear', 1, 5], slime: ['mossy_burrow', 'elder_bramble_slime', 1, 5], matriarch: ['thornback_hollow', 'thornback_matriarch', 1, 7],
  baron: ['mill_cellar', 'mouse_baron', 1, 7], marcus: ['marcus_sanctum', 'marcus_rattlesnake', 1, 9],
  mosskeeper: ['clockwork_cistern', 'clockwork_mosskeeper', 2, 14], frog: ['mire_grotto', 'mire_lantern_frog', 2, 16], veyra: ['drowned_scriptorium', 'archivist_veyra', 2, 18],
  crab: ['barnacle_vault', 'gilded_dredge_crab', 2, 19], bellkeeper: ['sunken_belfry', 'bellkeeper_sentinel', 2, 20],
  clackclaw: ['seaglass_grotto', 'captain_clackclaw', 3, 24], wisp: ['signal_tower', 'lighthouse_wisp', 3, 25], kraken: ['barnacle_drydock', 'tideglass_kraken', 3, 26], king: ['great_lighthouse', 'old_barnacle_king', 3, 27],
};
const HEROES = { warden: 'hearth_warden', pyro: 'ember_pyromancer', knight: 'ironbark_knight' };
const TIERS = ['cozy', 'adventurer', 'heroic'];

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return i < 0 ? [a, '1'] : [a.slice(0, i), a.slice(i + 1)]; }));
const pick = (name, all, fallback) => {
  const list = !opt[name] ? fallback : opt[name] === 'all' ? all : opt[name].split(',');
  for (const x of list) if (!all.includes(x)) throw new Error(`${name}=${x}? Choose from: ${all.join(', ')}`);
  return list;
};
const bosses = pick('boss', Object.keys(BOSSES), ['king']).flatMap((x) => x);
const heroes = pick('hero', Object.keys(HEROES), Object.keys(HEROES));
const tiers = pick('tier', TIERS, ['cozy']);
const skills = pick('skill', Object.keys(SKILLS), ['average']);
const runs = Number(opt.runs ?? 1);
const speed = Number(opt.speed ?? (opt.watch ? 1 : 2));

/** Lets the test player see what is going on. Only ever added here, never to the game itself. */
const eyes = {
  name: 'playtest-eyes',
  enforce: 'pre',
  transform(code, id) {
    if (!/HearthboundCanvas\.tsx$/.test(id.split('?')[0])) return null;
    const enter = /function enterArea\([^)]*\) \{/, hurt = /(function damageHero\(\s*rawAmount: number,\s*sourceName: string,[\s\S]*?\n      \) \{)/;
    if (!enter.test(code) || !hurt.test(code)) throw new Error('play test: enterArea or damageHero has moved, fix tools/playtest/play.mjs');
    return code
      .replace(hurt, `$1 const __before = heroState.hp; queueMicrotask(() => { const b = (window as any).__hb; if (b?.onHurt && heroState.hp < __before) b.onHurt(sourceName, __before - heroState.hp); });`)
      .replace(enter, `$& (window as any).__hb ??= { hero: heroState, rpg, enter: enterArea, mobs: () => activeArea.mobs, area: () => currentArea, time: () => elapsed, maxHp: () => getStats().maxHp, classId: () => rpg.classId, telegraphs: () => telegraphs, waves: () => shockwaves, puddles: () => puddles, traps: () => activeArea.sporeTraps, rocks: () => getFightRoom().rocks, bounds: () => getFightRoom().bounds, act3Fight: (kind: string) => (act3Fights as any).fights[kind], ticker: pixiApp.ticker, chests: () => activeArea.chests, quest: getQuestState };`);
  },
};
const server = await createServer({ root: ROOT, cacheDir: path.join(tmpdir(), 'hearthbound-playtest-cache'), logLevel: 'error', plugins: [eyes], server: { port: Number(opt.port ?? 5286), strictPort: true, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chromium', headless: !opt.watch, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const errors = new Set();
const shots = path.join(tmpdir(), 'hearthbound-playtest');
mkdirSync(shots, { recursive: true });

const save = (classId, worldTier, level, act) => ({
  version: 2, classId, worldTier, level, xp: 0, hearthDust: 300, activeAct: act, equipped: { weapon: null, helm: null, chest: null, boots: null, trinket: null }, bag: [], stash: [], lockedItemIds: [], talents: {}, talentsByClass: {}, spellMorphs: {},
  campUpgrades: {}, bounties: [], bountyCycleSeq: 1, codex: { killsByKind: {}, discoveredEpics: [] }, act1Completed: act > 1, act1FinaleSeen: act > 1, act2Completed: act > 2, act2FinaleSeen: act > 2, hints: { on: false, seen: [] },
});

/** Opens the game as a hero of that level, with ordinary rares on and every talent point and spell form used. */
export async function openHero(classId, tier, level, act) {
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  page.on('pageerror', (e) => errors.add(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.add(m.text()));
  await page.addInitScript((s) => { if (!localStorage.getItem('hearthbound.save.v2')) localStorage.setItem('hearthbound.save.v2', s); }, JSON.stringify(save(classId, tier, level, act)));
  await page.goto(url);
  await page.getByRole('button', { name: /Continue/i }).click();
  await page.waitForFunction(() => window.__hb, null, { timeout: 40000 });
  await page.evaluate(async ({ act, gear, speed }) => {
    const { rpg, ticker } = window.__hb;
    const [{ makeEverydayGear }, T, D, M] = await Promise.all(['/src/sim/testGear.ts', '/src/sim/talents.ts', '/src/data/talents.ts', '/src/data/morphs.ts'].map((m) => import(m)));
    if (gear !== 'none') rpg.equipped = makeEverydayGear(rpg.classId, rpg.level, act);
    const tree = D.TALENTS.filter((t) => t.classId === rpg.classId);
    const order = [...new Set(tree.map((t) => t.branch))].flatMap((b) => tree.filter((t) => t.branch === b).sort((x, y) => x.tier - y.tier));
    for (let again = true; again; ) { again = false; for (const t of order) { const next = T.allocateTalentPoint(t.id, rpg, rpg.talents); if (next !== rpg.talents) { rpg.talents = next; again = true; break; } } }
    for (const g of M.SPELL_MORPHS_BY_CLASS[rpg.classId]) if (rpg.level >= g.unlockLevel) rpg.spellMorphs = { ...rpg.spellMorphs, [g.slot]: 'a' };
    ticker.speed = speed;
  }, { act, gear: opt.gear, speed });
  await page.waitForTimeout(400);
  return page;
}

const rows = [];
async function play(boss, hero, tier, skill, run) {
  const [area, kind, act, usual] = BOSSES[boss];
  const level = Number(opt.level ?? usual);
  const page = await openHero(HEROES[hero], tier, level, act);
  try {
    await page.evaluate(([area]) => { const { hero, enter, maxHp } = window.__hb; enter(area, 400, 560, { silent: true }); hero.hp = maxHp(); hero.flaskCharges = 3; }, [area]);
    await page.waitForTimeout(300);
    const fight = page.evaluate(fightBoss, { kind, skill: SKILLS[skill], stand: Boolean(opt.stand), maxSec: Number(opt.max ?? 240) });
    for (let i = 0; i < Number(opt.shots ?? 0); i++) { await page.waitForTimeout(2500); await page.screenshot({ path: path.join(shots, `${boss}-${hero}-${tier}-${i}.png`) }); }
    const r = await fight;
    rows.push({ boss, hero, tier, skill, level, ...r });
    if (r.error) console.log('!!', r.error);
    if (opt.watch) await page.waitForTimeout(2500);
  } catch (e) { console.log(`!! ${boss} ${hero} ${tier} ${skill} #${run}: ${String(e.message).split('\n')[0]}`); }
  await page.close();
}

const jobs = bosses.flatMap((b) => heroes.flatMap((h) => tiers.flatMap((t) => skills.flatMap((s) => Array.from({ length: runs }, (_, i) => [b, h, t, s, i])))));
await Promise.all(Array.from({ length: Number(opt.pages ?? (opt.watch ? 1 : 2)) }, async () => { while (jobs.length) await play(...jobs.shift()); }));

const avg = (list, f) => list.reduce((n, x) => n + f(x), 0) / Math.max(1, list.length);
console.log('boss       hero   tier       skill    won   sec  low  flasks  what hurt (share of full health per fight)');
const groups = new Map();
for (const r of rows.filter((x) => !x.error)) { const k = [r.boss, r.hero, r.tier, r.skill].join(); groups.set(k, [...(groups.get(k) ?? []), r]); }
const order = (k) => { const [b, h, t, s] = k.split(','); return [Object.keys(BOSSES).indexOf(b), TIERS.indexOf(t), Object.keys(SKILLS).indexOf(s), Object.keys(HEROES).indexOf(h)].map((n) => String(n).padStart(2, '0')).join(''); };
for (const k of [...groups.keys()].sort((a, b) => order(a).localeCompare(order(b)))) {
  const list = groups.get(k), [b, h, t, s] = k.split(',');
  const hurt = {};
  for (const r of list) for (const [why, n] of Object.entries(r.hurt)) hurt[why] = (hurt[why] ?? 0) + n / list.length;
  const top = Object.entries(hurt).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([why, n]) => `${why.replace(/^\S+ (?=Captain|The L|Tide|Old|Mar|Bell)/, '')} ${Math.round(n * 100)}%`).join(', ');
  const lost = list.filter((r) => !r.won);
  console.log(`${b.padEnd(10)} ${h.padEnd(6)} ${t.padEnd(10)} ${s.padEnd(8)} ${`${list.length - lost.length}/${list.length}`.padEnd(5)} ${String(Math.round(avg(list, (r) => r.sec))).padStart(3)} ${String(Math.round(avg(list, (r) => r.low) * 100)).padStart(3)}%  ${avg(list, (r) => r.flasks).toFixed(1)}    ${top}${lost.length ? `  [lost with boss at ${lost.map((r) => `${Math.round(r.bossLow * 100)}%${r.fell ? '' : ' (time up)'}`).join(', ')}]` : ''}`);
}
console.log(`game ran at ${avg(rows, (r) => r.pace ?? 0).toFixed(1)}x · errors: ${errors.size ? [...errors].slice(0, 6).join(' | ') : 'none'}${opt.shots ? ` · pictures in ${shots}` : ''}`);
await browser.close();
await server.close();
process.exit(0);
