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

  // What a look into the bag is worth: a first trip through the game, then one more run of Act 3 in the gear it left
  const { evaluateItemUpgrade } = await load('/src/sim/stats.ts');
  const { createStarterGear } = await load('/src/data/items.ts');
  console.log('Of what drops, per run: wear it at once / worth a thought / only Dust, and the longest row of Dust');
  for (const classId of ['hearth_warden', 'ember_pyromancer', 'ironbark_knight']) {
    const sum = {};
    const rng = createRng(11);
    const heroes = Math.max(20, HEROES / 40);
    for (let h = 0; h < heroes; h++) {
      const worn = createStarterGear(classId);
      const owned = [];
      for (const [name, act, from, to] of [['Act 1', 1, 1, 9], ['Act 2', 2, 10, 19], ['Act 3', 3, 20, 28], ['again', 3, 28, 30]]) {
        const row = (sum[name] ??= { wear: 0, think: 0, dust: 0, dry: 0 });
        let dry = 0;
        let longest = 0;
        for (let i = 0; i < 76; i++) {
          const boss = i === 75 ? 'actboss' : i % 15 === 14 ? 'miniboss' : 'normal';
          if (!shouldMobDropLoot(boss, 0.1, rng)) continue;
          const item = generateSmartLootItem({ itemLevel: Math.round(from + ((to - from) * i) / 75), classId, tier: boss, magicFind: 0.1, rng, idSeed: `${h}${name}${i}`, actNumber: act, owned });
          const up = evaluateItemUpgrade(item, worn[item.slot], classId, worn);
          const special = item.setId || item.spellPower || item.passiveId;
          const isNew = special && !owned.some((o) => o.setId === item.setId && o.slot === item.slot && o.spellPower === item.spellPower && o.passiveId === item.passiveId);
          const kind = up.isEmptySlot || (up.percentDelta >= 8 && !worn[item.slot].spellPower && !worn[item.slot].passiveId) ? 'wear' : isNew || up.percentDelta >= -8 ? 'think' : 'dust';
          row[kind]++;
          dry = kind === 'dust' ? dry + 1 : 0;
          longest = Math.max(longest, dry);
          if (special) owned.push(item);
          if (kind === 'wear' || (kind === 'think' && up.percentDelta > 0)) worn[item.slot] = item;
        }
        row.dry += longest;
      }
    }
    for (const [name, r] of Object.entries(sum)) console.log(`  ${classId.padEnd(17)}${name.padEnd(7)}${[r.wear, r.think, r.dust, r.dry].map((n) => (n / heroes).toFixed(1).padStart(6)).join(' ')}`);
  }

  // Dust: what one trip through an act brings when gear nobody wears is salvaged, against what there is to buy
  const { getSalvageDustValue, ENCHANT_DUST_COST } = await load('/src/sim/loot.ts');
  const { createAllAreaStates } = await load('/src/render/areaRuntime.ts');
  const { ACT_HOMES } = await load('/src/sim/actHomes.ts');
  const { CHESTS, getChestKind } = await load('/src/sim/chests.ts');
  const { createInitialBounties, replaceClaimedBounty } = await load('/src/sim/bounties.ts');
  const { STORY_QUESTS } = await load('/src/data/storyQuests.ts');
  const { getForgeCost } = await load('/src/sim/forging.ts');
  const { GAMBLE_SLOT_COSTS } = await load('/src/sim/difficulty.ts');
  const { SIGHT_GIFT, SIGHTS } = await load('/src/data/sights.ts');
  const house = await load('/src/data/housing.ts');
  const { GARDEN_TOOLS } = await load('/src/data/garden.ts');
  const { RODS } = await load('/src/data/fishing.ts');
  const { HARBOR } = await load('/src/data/harbor.ts');
  const add = (list, by) => list.reduce((n, x) => n + by(x), 0);
  const JOBS = 6;
  console.log(`Dust from one trip through an act, with ${JOBS} jobs from the board: salvage + chests + herbs + jobs = every run; stories and postcards come once`);
  const areas = createAllAreaStates(10, 'cozy', createRng(1));
  for (const [act, from, to] of [[1, 1, 9], [2, 10, 19], [3, 20, 28]]) {
    const rng = createRng(3);
    let salvage = 0;
    for (let h = 0; h < 300; h++) {
      const worn = {};
      for (let i = 0; i < 76; i++) {
        const boss = i === 75 ? 'actboss' : i % 15 === 14 ? 'miniboss' : 'normal';
        if (!shouldMobDropLoot(boss, 0.1, rng)) continue;
        const item = generateSmartLootItem({ itemLevel: Math.round(from + ((to - from) * i) / 75), classId: 'hearth_warden', tier: boss, magicFind: 0.1, rng, idSeed: `${h}-${i}`, actNumber: act });
        const old = worn[item.slot];
        const better = evaluateItemUpgrade(item, old ?? null, 'hearth_warden').verdict === 'upgrade';
        if (better) worn[item.slot] = item;
        const spare = better ? old : item;
        if (spare && spare.rarity !== 'epic') salvage += getSalvageDustValue(spare) / 300;
      }
    }
    const mine = Object.values(areas).filter((a) => { const seen = new Set(); const go = (id) => { if (seen.has(id) || id === 'player_cottage') return; seen.add(id); areas[id]?.portals.forEach((d) => { if (!Object.values(ACT_HOMES).some((x) => x.area === d.targetArea)) go(d.targetArea); }); }; go(ACT_HOMES[act].area); return seen.has(a.id); });
    const chests = add(mine, (a) => add(a.chests, (c) => CHESTS[getChestKind(c)].dust[act]));
    const herbs = add(mine, (a) => a.herbs.length) * 2;
    let board = createInitialBounties();
    let jobs = 0;
    for (let n = 0; n < 60; n++) {
      if (n >= 60 - JOBS * 5) jobs += board[n % board.length].dustReward / 5;
      const id = board[n % board.length].id;
      board = replaceClaimedBounty(board.map((x) => (x.id === id ? { ...x, progress: x.goal } : x)), id, n + 10, { act, residents: ['fisher'], standing: 0, level: to }).bounties;
    }
    const quests = STORY_QUESTS.filter((q) => q.act === act);
    const once = add(quests, (q) => (act === 1 ? 30 + q.level * 3 : 40 + q.level * 2)) / 3 + SIGHTS.filter((x) => x.act === act).length * SIGHT_GIFT.dust;
    console.log(`  Act ${act}   ${[salvage, chests, herbs, jobs].map((n) => Math.round(n)).join(' + ')} = ${Math.round(salvage + chests + herbs + jobs)}, and ${Math.round(once)} once`);
  }
  const forge = add([0, 1, 2, 3, 4], (r) => getForgeCost(r).dust);
  const shop = {
    furniture: add(house.FURNITURE_CATALOG, (f) => f.dustCost),
    rooms: add(house.ROOM_CATALOG, (r) => r.cost),
    garden: add(house.SOIL_RANKS, (r) => r.cost) + add(GARDEN_TOOLS, (t) => t.cost),
    rods: add(RODS, (r) => r.price),
    harbor: add(HARBOR, (h) => h.cost.dust),
  };
  console.log('To buy once: ' + Object.entries(shop).map(([k, v]) => `${k} ${v}`).join(', ') + `, together ${add(Object.values(shop), (v) => v)}`);
  console.log(`Again and again: a relic ${Math.min(...Object.values(GAMBLE_SLOT_COSTS))} to ${Math.max(...Object.values(GAMBLE_SLOT_COSTS))}, an enchant ${ENCHANT_DUST_COST}, one piece forged to +5 ${forge} (all five ${forge * 5})`);
} finally { await server.close(); }
