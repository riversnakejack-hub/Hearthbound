// Plays the whole story on paper: which level and gear a hero really has at each boss, with the game's own foes, drops and experience.
//   node tools/playtest/journey.mjs                 one clear of each act on Cozy
//   node tools/playtest/journey.mjs tier=adventurer clears=2 share=0.7
// `share` is how many of an act's ordinary foes the hero bothers to fight.
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const tier = opt.tier ?? 'cozy', clears = Number(opt.clears ?? 1), share = Number(opt.share ?? 0.7), people = Number(opt.heroes ?? 40);
const server = await createServer({ root: ROOT, cacheDir: path.join(tmpdir(), 'hearthbound-loot-cache'), logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, watch: null } });
try {
  const load = (p) => server.ssrLoadModule(p);
  const { generateSmartLootItem, shouldMobDropLoot } = await load('/src/sim/loot.ts');
  const { createRng } = await load('/src/sim/rng.ts');
  const { computeHeroStats, evaluateItemUpgrade } = await load('/src/sim/stats.ts');
  const { awardExperience, getKillXp, getSpellRankSpec, getUnlockedSpellRank, applyHasteToCooldown } = await load('/src/sim/combat.ts');
  const { getSpellsForClass } = await load('/src/data/spells.ts');
  const { createActRun } = await load('/src/render/areaRuntime.ts');
  const { WORLD_TIERS } = await load('/src/sim/difficulty.ts');
  const { STORY_QUESTS } = await load('/src/data/storyQuests.ts');
  const { getQuestXp } = await load('/src/sim/storyQuests.ts');
  const { HEROES, makeStartingSave } = await load('/src/dev/startingPoints.ts');
  const mid = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
  const cfg = WORLD_TIERS[tier];
  /** Damage a second from the five ordinary spells, with a quarter lost to dodging. Talents and spell forms come on top. */
  const damage = (st, classId, level) => 0.75 * getSpellsForClass(classId).filter((s) => s.targetMode !== 'self' && s.hotkey !== '6').reduce((sum, s) => {
    const r = getSpellRankSpec(s, getUnlockedSpellRank(level));
    return r && level >= (s.ranks[1].unlockLevel ?? 1) ? sum + (((r.minValue + r.maxValue) / 2 + st.power * 0.65) * (1 + st.critChance * 0.6)) / applyHasteToCooldown(r.cooldownSec, st.haste) : sum;
  }, 0);
  for (const [name, classId] of Object.entries(HEROES)) {
    const at = new Map();
    for (let n = 0; n < people; n++) {
      const rng = createRng(n * 101 + 7);
      const worn = { weapon: null, helm: null, chest: null, boots: null, trinket: null };
      let level = 1, xp = 0, id = 0;
      const earn = (gained) => ({ level, xp } = awardExperience(level, xp, Math.round(gained * (1 + cfg.xpBonusPct))));
      for (const act of [1, 2, 3]) for (let clear = 0; clear < clears; clear++) {
        const run = createActRun(act, level, tier, n + clear * 977);
        const foes = Object.values(run.areas).flatMap((a) => a.mobs).filter((m) => !m.isDummy && !m.dormant && !m.teaOnly).filter((m) => m.tier !== 'normal' || rng() < share);
        const native = (m) => (m.nativeLevel ?? m.level) + (m.tier === 'actboss' ? 50 : m.tier === 'miniboss' ? 0.5 : 0);
        foes.sort((a, b) => native(a) - native(b));
        const quests = clear === 0 ? STORY_QUESTS.filter((q) => q.act === act).sort((a, b) => a.level - b.level) : [];
        for (const mob of foes) {
          while (quests.length && quests[0].level <= (mob.nativeLevel ?? mob.level)) earn(getQuestXp(quests.shift()));
          if (mob.tier !== 'normal') {
            const key = `${act}${clear ? '+' : ''} ${mob.kind}`;
            const talents = makeStartingSave(classId, tier, { act, level }, false).talents;
            const st = computeHeroStats(level, classId, worn, talents, 0);
            at.set(key, [...(at.get(key) ?? []), { level, foe: mob.nativeLevel ?? mob.level, now: mob.level, power: st.power, hp: st.maxHp, rares: Object.values(worn).filter((i) => i && i.rarity !== 'common' && i.rarity !== 'uncommon').length, sec: mob.maxHp / damage(st, classId, level) }]);
          }
          earn(getKillXp(mob));
          if (!shouldMobDropLoot(mob.tier, 0.05, rng)) continue;
          const item = generateSmartLootItem({ itemLevel: mob.level, classId, tier: mob.tier, magicFind: cfg.magicFindBonus + 0.05, rng, idSeed: `${id++}`, actNumber: act, bossKind: mob.tier === 'normal' ? undefined : mob.kind, epicChanceMult: cfg.epicChanceMult });
          if (evaluateItemUpgrade(item, worn[item.slot], classId, worn).verdict === 'upgrade') worn[item.slot] = item;
        }
      }
    }
    console.log(`\n${name}, ${tier}, ${clears} clear${clears > 1 ? 's' : ''} of each act`);
    for (const [key, list] of at) { const m = (f) => mid(list.map((x) => x[f])); console.log(`  ${key.padEnd(25)} hero ${String(m('level')).padStart(2)}  boss ${String(m('foe')).padStart(2)}${m('now') !== m('foe') ? ` (now ${m('now')})` : ''}  power ${String(Math.round(m('power'))).padStart(3)}  health ${String(m('hp')).padStart(4)}  rares ${m('rares')}/5  about ${Math.round(m('sec'))} s`); }
  }
} finally { await server.close(); }
process.exit(0);
