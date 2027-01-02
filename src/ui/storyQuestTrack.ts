import { QUEST_GIVERS } from '../data/storyQuests';
import { describeObjective, getCurrentQuest, getQuestStatus, getRequiredLevel } from '../sim/storyQuests';
import type { HeroHudSnapshot } from '../sim/types';

export interface QuestTrack {
  title: string;
  /** Instead of the book. */
  icon?: string;
  line: string;
  /** The giver has something for the hero. */
  calling: boolean;
}

/** What the tracker under the map says about the act's story. */
export function getQuestTrack(hud: HeroHudSnapshot): QuestTrack {
  // What is going on right now comes first
  if (hud.favorNote) return { ...hud.favorNote, icon: '', calling: true };
  const giver = QUEST_GIVERS[hud.actNumber];
  const quest = getCurrentQuest(hud.storyQuests, hud.actNumber);
  if (!quest) {
    const [plan] = hud.eveningPlans;
    if (plan) return { title: plan.name, icon: plan.icon, line: `${plan.how}.`, calling: false };
    return { title: 'Every story told', line: 'All six quests of this act are finished.', calling: false };
  }
  switch (getQuestStatus(hud.storyQuests, quest, hud.level)) {
    case 'offered':
      return { title: quest.title, line: `${giver.name} wants a word at ${giver.home}.`, calling: true };
    case 'ready':
      return { title: quest.title, line: `Done! Go back to ${giver.name} for your reward.`, calling: true };
    case 'active':
      return { title: quest.title, line: hud.storyQuestNote ?? describeObjective(hud.storyQuests, hud.actNumber) ?? '', calling: false };
    default:
      return { title: quest.title, line: `Opens at level ${getRequiredLevel(quest)}.`, calling: false };
  }
}
