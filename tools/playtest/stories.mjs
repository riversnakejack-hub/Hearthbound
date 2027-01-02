/**
 * Plays all eighteen stories from "I'll do it" to the reward: goes to every spot, beats whoever springs out, walks beside companions.
 * It jumps from place to place and hits with one blow, so it shows that every story can be finished, not how it feels.
 *
 *   node tools/playtest/stories.mjs [port=5287] [act=2] [out=folder]
 *
 * Needs a dev server. It plays in a browser of its own, so no save is touched. Leave the source alone while it runs.
 */
import { mkdirSync } from 'node:fs';
import { at, b, errs, source, start } from './lab.mjs';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split(/=(.*)/s).slice(0, 2)));
const out = opt.out ?? 'test-results/stories';
const only = opt.act ? `a${opt.act}` : '';
mkdirSync(out, { recursive: true });
const say = (...a) => console.log(...a);
const { STORY_QUESTS } = await source('/src/data/storyQuests.ts');
const { ACT_HOMES } = await source('/src/sim/actHomes.ts');

const key = { 1: 'r', 2: 'o', 3: 'o' };
for (const act of [1, 2, 3]) {
  if (only && !only.startsWith(`a${act}`)) continue;
  const before = STORY_QUESTS.filter((q) => q.act < act).map((q) => q.id);
  const p = await start('hearth_warden', { activeAct: act, level: 30, worldTier: 'cozy', act1Completed: act > 1, act2Completed: act > 2, storyQuests: { active: {}, done: before, gifts: {} } });
  await p.evaluate(() => __god(true));
  const home = ACT_HOMES[act]; const giver = home.orin && act !== 1 ? home.orin : home.rowan;
  for (const quest of STORY_QUESTS.filter((q) => q.act === act)) {
    const t0 = Date.now(); const words = new Set(); let note = '';
    const goHome = async () => { if ((await p.evaluate(() => __a())) !== home.area) await p.evaluate(([a, x, y]) => __enter(a, x, y), [home.area, giver.x, giver.y + 60]); await at(p, giver.x, giver.y + 60); await p.waitForTimeout(500); };
    await goHome(); await p.keyboard.press(key[act]); const go = p.getByRole('button', { name: 'I’ll do it' });
    await go.click({ timeout: 6000 }).catch(async () => { note = 'could not accept'; await p.screenshot({ path: `${out}/${quest.id}.png` }); }); await p.keyboard.press('Escape');
    const fight = async () => { for (let i = 0; i < 40; i++) { const left = await p.evaluate(() => { const foes = __m().filter((m) => m.alive && /quest/i.test(m.id + (m.eventId ?? ''))); foes.forEach((m) => __hit(m, 99999, false)); return foes.length; }); if (!left) return; await p.waitForTimeout(120); } };
    const stepNo = () => p.evaluate((id) => Object.values(__rpg.storyQuests.active).find((x) => x?.id === id)?.step ?? -1, quest.id);
    const hear = async () => { const m = await p.evaluate(() => __h.statusMessage); if (m) words.add(m); };
    for (const [n, step] of quest.steps.entries()) {
      if (note) break;
      if ((await p.evaluate(() => __a())) !== step.area) { await p.evaluate(([a, x, y]) => __enter(a, x, y), [step.area, 200, 390]); await p.waitForTimeout(700); }
      const end = Date.now() + 90000;
      while ((await stepNo()) === n && Date.now() < end) {
        if (step.kind === 'light' || step.kind === 'race' || step.kind === 'recover' || step.kind === 'search') {
          for (const x of step.spots) { if ((await stepNo()) !== n) break; await at(p, x.x, x.y); await p.waitForTimeout(260); await fight(); await hear(); await p.waitForTimeout(160); }
        } else if (step.kind === 'hunt') { await at(p, step.at.x, step.at.y + 200); await p.waitForTimeout(400); await p.evaluate(() => 0); await fight(); await p.waitForTimeout(300); }
        else if (step.kind === 'defend') { await at(p, step.at.x, step.at.y + 60); await p.waitForTimeout(300); await fight(); }
        else { const w = await p.evaluate(() => { const v = __quests.scene?.walker; return v ? { x: v.x, y: v.y } : null; }); if (w) await at(p, w.x + 20, w.y + 30); await p.waitForTimeout(200); await fight(); }
        await hear();
      }
      if ((await stepNo()) === n) { note = `stuck at step ${n + 1} (${step.kind})`; await p.screenshot({ path: `${out}/${quest.id}.png` }); }
    }
    if (!note) {
      await goHome(); await p.keyboard.press(key[act]); await p.locator('.hb-story-rewards .hb-story-pick').first().click({ timeout: 5000 }).catch(() => (note = 'no reward shown'));
      if (quest.gifts) await p.locator('.hb-story-gifts .hb-story-pick').first().click({ timeout: 3000 }).catch(() => (note = 'no gift to choose'));
      if (quest.id === 'a1_round' || quest.gifts) await p.screenshot({ path: `${out}/${quest.id}.png` });
      await p.getByRole('button', { name: 'Take it' }).click({ timeout: 4000 }).catch(() => (note ||= 'could not take it')); await p.waitForTimeout(400); await p.keyboard.press('Escape');
      if (!(await p.evaluate((id) => __rpg.storyQuests.done.includes(id), quest.id))) note ||= 'not written down as done';
    }
    say(`${note ? '✗' : '✓'} ${quest.id.padEnd(11)} ${String(Math.round((Date.now() - t0) / 1000)).padStart(3)} s  ${note || [...words].slice(-1)[0]?.slice(0, 90)}`);
    if (note) await p.evaluate((id) => { const q = __rpg.storyQuests; const a = { ...q.active }; for (const k in a) if (a[k]?.id === id) delete a[k]; __rpg.storyQuests = { ...q, active: a, done: [...q.done, id] }; __quests.restart(); }, quest.id);
  }
  await p.close();
}
say('errors', errs); await b.close();
