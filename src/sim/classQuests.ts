import { CLASS_ORIGIN_QUESTS, CLASS_QUEST_ORDER } from '../data/classQuests';
import type { ClassId, ClassQuestProgress, ClassQuestState } from './types';

export type ClassQuestStatus = 'locked' | 'offered' | 'active' | 'ready' | 'done';

export function createClassQuestState(): ClassQuestState {
  return {};
}

export function sanitizeClassQuests(raw: unknown): ClassQuestState {
  if (!raw || typeof raw !== 'object') return {};
  const rec = raw as Record<string, unknown>;
  const out: ClassQuestState = {};
  for (const classId of CLASS_QUEST_ORDER) {
    const entry = rec[classId];
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    const stage = typeof e.stage === 'number' && Number.isFinite(e.stage) ? Math.max(0, Math.min(3, Math.floor(e.stage))) : 0;
    const progress = typeof e.progress === 'number' && Number.isFinite(e.progress) ? Math.max(0, Math.floor(e.progress)) : 0;
    out[classId] = {
      accepted: e.accepted === true,
      stage,
      progress,
      completed: e.completed === true,
    };
  }
  return out;
}

export function getClassQuestStatus(state: ClassQuestState | undefined, classId: ClassId, heroLevel: number): ClassQuestStatus {
  const def = CLASS_ORIGIN_QUESTS[classId];
  const entry = state?.[classId];
  if (entry?.completed) return 'done';
  if (entry?.accepted) {
    return entry.stage >= def.chapters.length ? 'ready' : 'active';
  }
  return heroLevel >= def.unlockLevel ? 'offered' : 'locked';
}

export function acceptClassQuest(
  state: ClassQuestState | undefined,
  classId: ClassId,
  heroLevel: number,
): ClassQuestState {
  if (getClassQuestStatus(state, classId, heroLevel) !== 'offered') return state ?? {};
  return {
    ...(state ?? {}),
    [classId]: { accepted: true, stage: 0, progress: 0, completed: false },
  };
}

export function recordClassQuestEvent(
  state: ClassQuestState | undefined,
  classId: ClassId,
  event: 'kill' | 'miniboss' | 'major_boss',
): { next: ClassQuestState; advancedNote: string | null } {
  const current: ClassQuestProgress | undefined = state?.[classId];
  if (!current || !current.accepted || current.completed) {
    return { next: state ?? {}, advancedNote: null };
  }
  const def = CLASS_ORIGIN_QUESTS[classId];
  const chapter = def.chapters[current.stage];
  if (!chapter) return { next: state ?? {}, advancedNote: null };

  const matches =
    chapter.kind === 'kills'
      ? event === 'kill' || event === 'miniboss' || event === 'major_boss'
      : chapter.kind === 'miniboss'
        ? event === 'miniboss' || event === 'major_boss'
        : event === 'major_boss';

  if (!matches) return { next: state ?? {}, advancedNote: null };

  const nextProgress = current.progress + 1;
  if (nextProgress >= chapter.goal) {
    const nextStage = current.stage + 1;
    return {
      next: {
        ...(state ?? {}),
        [classId]: { accepted: true, stage: nextStage, progress: 0, completed: false },
      },
      advancedNote: chapter.doneNote,
    };
  }
  return {
    next: {
      ...(state ?? {}),
      [classId]: { ...current, progress: nextProgress },
    },
    advancedNote: null,
  };
}

export function claimClassQuestReward(
  state: ClassQuestState | undefined,
  classId: ClassId,
): { next: ClassQuestState; claimed: boolean; dustReward: number } {
  const current = state?.[classId];
  const def = CLASS_ORIGIN_QUESTS[classId];
  if (!current || !current.accepted || current.completed || current.stage < def.chapters.length) {
    return { next: state ?? {}, claimed: false, dustReward: 0 };
  }
  return {
    next: {
      ...(state ?? {}),
      [classId]: { ...current, completed: true },
    },
    claimed: true,
    dustReward: def.dustReward,
  };
}

export function describeClassQuestStep(state: ClassQuestState | undefined, classId: ClassId): string | null {
  const entry = state?.[classId];
  if (!entry || !entry.accepted || entry.completed) return null;
  const def = CLASS_ORIGIN_QUESTS[classId];
  const chapter = def.chapters[entry.stage];
  if (!chapter) return `Ready to claim ${def.weaponLookName}!`;
  return chapter.goal > 1 ? `${chapter.objective} (${entry.progress}/${chapter.goal})` : chapter.objective;
}

export function countCompletedClassQuests(state: ClassQuestState | undefined): number {
  if (!state) return 0;
  return CLASS_QUEST_ORDER.filter((id) => state[id]?.completed === true).length;
}
