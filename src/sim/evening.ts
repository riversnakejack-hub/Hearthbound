import { SCROLL_DUNGEON_MAP } from '../data/mapScrolls';
import { VOW_SHELF } from '../data/vows';
import { BOSS_MEDALS, BOSS_PAGES } from './collection';
import { getGiantOut } from './giants';
import type { PersistentRpgState } from './types';

/** Something worth an evening, once the stories are told. */
export interface EveningPlan {
  icon: string;
  name: string;
  how: string;
}

export const EVENING_PLANS = 3;

type Veteran = Pick<
  PersistentRpgState,
  'level' | 'codex' | 'vows' | 'giants' | 'mapScrolls' | 'deepKettle' | 'bossRushBests' | 'worldTier' | 'classId' | 'act1Completed' | 'act2Completed' | 'act3Completed'
>;

/**
 * Three things to do for a hero who has seen the last act through. Each day starts somewhere else in the list, so the mix changes;
 * whatever is not done today simply comes round again.
 */
export function getEveningPlans(s: Veteran, today: number): EveningPlan[] {
  if (!s.act3Completed) return [];
  const plans: EveningPlan[] = [];

  const giant = getGiantOut(s, today);
  if (giant) plans.push({ icon: '👣', name: `Find ${giant.name}`, how: `Somewhere out in Act ${giant.act}. Far too big to miss` });

  // The first boss of the book that still keeps a medal back
  const medal = BOSS_PAGES.flatMap((page) => BOSS_MEDALS.filter((m) => !s.codex.bossBook?.[page.kind]?.medals.includes(m.id)).map((m) => ({ page, m })))[0];
  if (medal) plans.push({ icon: medal.m.icon, name: `${medal.m.name}: ${medal.page.name}`, how: medal.m.task });

  const scroll = s.mapScrolls?.held[0];
  if (scroll) plans.push({ icon: '🗞️', name: `A scroll for ${SCROLL_DUNGEON_MAP[scroll.dungeon].name.replace(/^The /, 'the ')}`, how: 'Open it at the Deep Kettle in camp' });

  const shelf = VOW_SHELF.find((v) => !s.vows?.shelf.includes(v.id));
  if (shelf) plans.push({ icon: '🏮', name: `A vow: ${shelf.name}`, how: 'Light it at the Vow Shrine, then beat the boss of any act' });

  const floor = (Math.floor((s.deepKettle?.bestFloor ?? 0) / 5) + 1) * 5;
  plans.push({ icon: '🫖', name: `Floor ${floor} of the Deep Kettle`, how: 'From there you can start again whenever you like' });

  const from = today % plans.length;
  return [...plans.slice(from), ...plans.slice(0, from)].slice(0, EVENING_PLANS);
}
