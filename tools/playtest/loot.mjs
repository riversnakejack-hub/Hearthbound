// Rolls thousands of drops with the game's own rules, to see what a hero really gets.
//   node tools/playtest/loot.mjs            all bosses, all tiers
//   node tools/playtest/loot.mjs heroes=20000
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const HEROES = Number(opt.heroes ?? 4000);
const server = await createServer({ root: ROOT, cacheDir: path.join(tmpdir(), 'hearthbound-loot-cache'), logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, watch: null } });
try {
  const load = (p) => server.ssrLoadModule(p);
  const { generateSmartLootItem, getBossPityBonus, shouldMobDropLoot } = await load('/src/sim/loot.ts');
  const { addMarks, createPowerBook, isOwnEpic } = await load('/src/sim/powerBook.ts');
  const { createRng } = await load('/src/sim/rng.ts');
  const { WORLD_TIERS } = await load('/src/sim/difficulty.ts');
  const tiers = Object.entries(WORLD_TIERS);
  const mid = (list, share) => list.sort((a, b) => a - b)[Math.floor(list.length * share)];

  const until = (kind, tier, boss, mult, useBar, rng) => {
    let book = createPowerBook();
    for (let win = 1, dry = 0; ; win++) {
      const item = generateSmartLootItem({ itemLevel: 10, classId: 'hearth_warden', tier: boss, magicFind: 0.1, rng, idSeed: 'x', bossKind: kind, epicChanceMult: mult, pityBonus: getBossPityBonus(dry) });
      const own = isOwnEpic(kind, item);
      if (own) return win;
      dry = item.rarity === 'epic' ? 0 : dry + 1;
      const res = addMarks(book, kind, tier, own);
      book = res.book;
      if (useBar && res.isFullNow) return win;
    }
  };
  console.log('Wins until the first epic of that boss: half of all heroes / the unlucky tenth / the unluckiest');
  for (const [tier, cfg] of tiers) for (const [name, kind, boss] of [['mini-boss', 'grumble_bear', 'miniboss'], ['act boss', 'marcus_rattlesnake', 'actboss']]) {
    const row = [false, true].map((bar) => { const rng = createRng(77); const w = Array.from({ length: HEROES }, () => until(kind, tier, boss, cfg.epicChanceMult, bar, rng)); return `${mid(w, 0.5)} / ${mid(w, 0.9)} / ${Math.max(...w)}`; });
    console.log(`  ${tier.padEnd(11)}${name.padEnd(10)} without the bar ${row[0].padEnd(13)} with it ${row[1]}`);
  }
  console.log('One run of an act (70 foes, 5 mini-bosses, 1 act boss), on average');
  for (const [tier, cfg] of tiers) {
    const n = { common: 0, uncommon: 0, rare: 0, epic: 0, set: 0, named: 0 };
    const rng = createRng(5);
    for (let run = 0; run < HEROES / 4; run++) for (const [kind, boss, count] of [[undefined, 'normal', 70], ['grumble_bear', 'miniboss', 5], ['marcus_rattlesnake', 'actboss', 1]]) for (let i = 0; i < count; i++) {
      if (!shouldMobDropLoot(boss, 0.1, rng)) continue;
      const item = generateSmartLootItem({ itemLevel: 10, classId: 'hearth_warden', tier: boss, magicFind: 0.1, rng, idSeed: 'x', bossKind: kind, epicChanceMult: cfg.epicChanceMult });
      n[item.rarity]++;
      if (item.setId) n.set++;
      if (item.spellPower) n.named++;
    }
    console.log(`  ${tier.padEnd(11)}` + Object.entries(n).map(([k, v]) => `${k} ${(v / (HEROES / 4)).toFixed(2)}`).join('   '));
  }
} finally { await server.close(); }
