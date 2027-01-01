import { describe, expect, it } from 'vitest';
import { CLASS_ORIGIN_QUESTS, CLASS_QUEST_ORDER } from '../data/classQuests';
import { ALL_LOOKS } from '../data/epicLooks';
import {
  acceptClassQuest,
  claimClassQuestReward,
  countCompletedClassQuests,
  createClassQuestState,
  describeClassQuestStep,
  getClassQuestStatus,
  recordClassQuestEvent,
  sanitizeClassQuests,
} from './classQuests';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import { getUnlockedTransmogs } from './transmog';

describe('Class Origin Quests (Roadmap Item H)', () => {
  it('defines a unique 3-chapter origin story and weapon look for every playable class', () => {
    for (const classId of CLASS_QUEST_ORDER) {
      const q = CLASS_ORIGIN_QUESTS[classId];
      expect(q.chapters).toHaveLength(3);
      expect(ALL_LOOKS[q.weaponLookId].slot).toBe('weapon');
    }
  });

  it('progresses cleanly from locked -> offered -> active (3 chapters) -> ready -> done and unlocks the weapon look', () => {
    let cq = createClassQuestState();
    expect(getClassQuestStatus(cq, 'ironbark_knight', 4)).toBe('locked');
    expect(getClassQuestStatus(cq, 'ironbark_knight', 5)).toBe('offered');

    cq = acceptClassQuest(cq, 'ironbark_knight', 5);
    expect(getClassQuestStatus(cq, 'ironbark_knight', 5)).toBe('active');
    expect(describeClassQuestStep(cq, 'ironbark_knight')).toContain('(0/15)');

    // Chapter 1: 15 kills
    let note: string | null = null;
    for (let i = 0; i < 15; i++) {
      const step = recordClassQuestEvent(cq, 'ironbark_knight', 'kill');
      cq = step.next;
      note = step.advancedNote;
    }
    expect(note).toBeTruthy();
    expect(cq.ironbark_knight?.stage).toBe(1);

    // Chapter 2: Mini-Boss
    const ch2 = recordClassQuestEvent(cq, 'ironbark_knight', 'miniboss');
    cq = ch2.next;
    expect(ch2.advancedNote).toBeTruthy();
    expect(cq.ironbark_knight?.stage).toBe(2);

    // Chapter 3: Major Boss
    const ch3 = recordClassQuestEvent(cq, 'ironbark_knight', 'major_boss');
    cq = ch3.next;
    expect(getClassQuestStatus(cq, 'ironbark_knight', 5)).toBe('ready');

    const claimed = claimClassQuestReward(cq, 'ironbark_knight');
    expect(claimed.claimed).toBe(true);
    expect(claimed.dustReward).toBe(35);
    expect(getClassQuestStatus(claimed.next, 'ironbark_knight', 5)).toBe('done');
    expect(countCompletedClassQuests(claimed.next)).toBe(1);

    // Unlocks the signature weapon look in Wardrobe & survives Zod save migration
    const save = { ...createDefaultSaveState(), level: 10, classQuests: claimed.next };
    const parsed = parseRpgSaveWithZod(save, createDefaultSaveState())!;
    expect(sanitizeClassQuests(parsed.classQuests).ironbark_knight?.completed).toBe(true);
    expect(getUnlockedTransmogs(parsed)).toContain('tmog_knight_worldhammer');
  });
});
