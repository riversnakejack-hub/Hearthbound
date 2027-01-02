import { describe, expect, it } from 'vitest';
import {
  canFireQueuedSpell,
  exportSaveBackupJson,
  HIT_STOP_BOSS_DEFEAT_SEC,
  parseSaveBackupJson,
  canQueueSpell,
  queueSpellInput,
  SPELL_QUEUE_WINDOW_SEC,
  stepHitStop,
  stepSpellQueue,
} from './combatFeel';
import { createDefaultSaveState } from './save';
import { computeWardMitigationMult } from './difficulty';

describe('combatFeel — spell queue, hit-stop, and save backup codec', () => {
  it('queues a spell within the input buffer and expires cleanly after the window', () => {
    let q = queueSpellInput('hearthbolt');
    expect(q.spellId).toBe('hearthbolt');
    expect(q.remainingSec).toBe(SPELL_QUEUE_WINDOW_SEC);

    expect(canFireQueuedSpell(q, 0.12, 0, false)).toBe(false);
    expect(canFireQueuedSpell(q, 0, 0.1, false)).toBe(false);
    expect(canFireQueuedSpell(q, 0, 0, true)).toBe(false);
    expect(canFireQueuedSpell(q, 0, 0, false)).toBe(true);

    q = stepSpellQueue(q, 0.1)!;
    expect(q).not.toBeNull();
    expect(stepSpellQueue(q, 0.2)).toBeNull();
  });

  it('steps hit-stop frames down to zero cleanly', () => {
    const first = stepHitStop(HIT_STOP_BOSS_DEFEAT_SEC, 0.016);
    expect(first.frozen).toBe(true);
    expect(first.remainingSec).toBeGreaterThan(0);

    const done = stepHitStop(first.remainingSec, 0.1);
    expect(done.frozen).toBe(true);
    expect(done.remainingSec).toBe(0);

    const resumed = stepHitStop(0, 0.016);
    expect(resumed.frozen).toBe(false);
  });

  it('round-trips a save backup through JSON and rejects invalid backups safely', () => {
    const original = { ...createDefaultSaveState(), level: 18, hearthDust: 1420, sunkenBrass: 34, act1Completed: true };
    const json = exportSaveBackupJson(original);
    const restored = parseSaveBackupJson(json);

    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.state.level).toBe(18);
      expect(restored.state.hearthDust).toBe(1420);
      expect(restored.state.sunkenBrass).toBe(34);
      expect(restored.state.act1Completed).toBe(true);
    }

    expect(parseSaveBackupJson('{broken json').ok).toBe(false);
    expect(parseSaveBackupJson(JSON.stringify({ version: 99 })).ok).toBe(false);
  });

  it('keeps Ironbark Ward sturdy on Cozy/regular hits while cracking on consecutive boss ground hits on Adventurer/Heroic', () => {
    expect(computeWardMitigationMult(false, true, 0, 'heroic')).toBe(1);
    expect(computeWardMitigationMult(true, false, 3, 'heroic')).toBe(0.7);
    expect(computeWardMitigationMult(true, true, 3, 'cozy')).toBe(0.7);
    expect(computeWardMitigationMult(true, true, 0, 'adventurer')).toBe(0.7);
    expect(computeWardMitigationMult(true, true, 1, 'adventurer')).toBe(0.85);
    expect(computeWardMitigationMult(true, true, 2, 'adventurer')).toBe(1);
    expect(computeWardMitigationMult(true, true, 1, 'heroic')).toBe(0.9);
    expect(computeWardMitigationMult(true, true, 2, 'heroic')).toBe(1);
  });
});

describe('what may wait in the queue', () => {
  it('lets in a spell that will be ready, and keeps out one that will not', () => {
    expect(canQueueSpell(0.2, 0)).toBe(true);
    expect(canQueueSpell(0.2, 0.4)).toBe(true);
    expect(canQueueSpell(0.2, 3)).toBe(false);
    expect(canQueueSpell(0.6, 0)).toBe(false);
  });
});
