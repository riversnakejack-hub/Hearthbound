import { QUEST_GIVERS, STORY_QUESTS, type StoryQuest } from '../data/storyQuests';
import { describeObjective, getQuestStatus, getRequiredLevel, type StoryQuestStatus } from '../sim/storyQuests';
import { HelpTip } from './HelpTip';
import type { ActId, HeroHudSnapshot } from '../sim/types';

interface QuestLogPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
}

const ACT_STORIES: Record<ActId, string> = { 1: 'Act 1 · Rowan’s lost lanterns', 2: 'Act 2 · Why Orin stayed' };
const MARKS: Record<StoryQuestStatus, string> = { done: '✓', ready: '?', active: '◆', offered: '!', locked: '·' };

function getLine(hud: HeroHudSnapshot, quest: StoryQuest, status: StoryQuestStatus): string {
  const giver = QUEST_GIVERS[quest.act];
  switch (status) {
    case 'done': {
      const gift = quest.gifts?.find((g) => g.id === hud.storyQuests.gifts[quest.id]);
      return gift ? `Finished. The lantern went to: ${gift.label} (${gift.effect}).` : 'Finished.';
    }
    case 'ready':
      return `Go back to ${giver.name} at ${giver.home} and choose your reward.`;
    case 'active':
      return describeObjective(hud.storyQuests, quest.act) ?? '';
    case 'offered':
      return `${giver.name} has something to ask you at ${giver.home}.`;
    default:
      return hud.level < getRequiredLevel(quest) ? `Opens at level ${getRequiredLevel(quest)}.` : 'Opens after the quest before it.';
  }
}

export function QuestLogPanel({ hud, onClose }: QuestLogPanelProps) {
  const acts: readonly ActId[] = hud.actNumber === 2 ? [2, 1] : hud.act1Completed ? [1, 2] : [1];
  return (
    <aside className="hb-drawer hb-drawer-right hb-quest-log" aria-label="Quest Log">
      <div className="hb-drawer-head">
        <div>
          <h2>📖 Quest Log</h2>
          <p className="hb-drawer-sub">Gold marks on the map show where to go</p>
        </div>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Quest Log">
          ✕
        </button>
      </div>
      <HelpTip topic="quests" />
      {acts.map((act) => {
        const quests = STORY_QUESTS.filter((q) => q.act === act);
        return (
          <section key={act} className="hb-log-act">
            <h3>
              {ACT_STORIES[act]}
              <span>
                {quests.filter((q) => hud.storyQuests.done.includes(q.id)).length}/{quests.length}
              </span>
            </h3>
            <ol>
              {quests.map((quest) => {
                const status = getQuestStatus(hud.storyQuests, quest, hud.level);
                return (
                  <li key={quest.id} className={`is-${status}`}>
                    <span className="hb-log-mark" aria-hidden="true">
                      {MARKS[status]}
                    </span>
                    <div>
                      <strong>{quest.title}</strong>
                      <p>{getLine(hud, quest, status)}</p>
                      {(status === 'active' || status === 'ready') && <p className="hb-log-words">{quest.offer}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </aside>
  );
}
