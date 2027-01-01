import { useState } from 'react';
import { QUEST_GIVERS } from '../data/storyQuests';
import { createQuestRewards, describeObjective, getCurrentQuest, getQuestStatus, getQuestXp, getRequiredLevel } from '../sim/storyQuests';
import type { HeroHudSnapshot } from '../sim/types';
import { ItemTooltip } from './ItemTooltip';

export interface StoryQuestActions {
  onAcceptQuest: () => void;
  onFinishQuest: (rewardIndex: number, giftId?: string) => void;
}

/** The giver's side of the story: the offer, how it is going, or the thanks with a reward to choose. */
export function StoryQuestCard({ hud, onAcceptQuest, onFinishQuest }: { hud: HeroHudSnapshot } & StoryQuestActions) {
  const [picked, setPicked] = useState<{ quest: string; reward?: number; gift?: string }>({ quest: '' });
  const act = hud.actNumber;
  const quest = getCurrentQuest(hud.storyQuests, act);
  if (!quest) return null;
  const status = getQuestStatus(hud.storyQuests, quest, hud.level);
  const giver = QUEST_GIVERS[act];
  const choice = picked.quest === quest.id ? picked : { quest: quest.id };
  const farHint = hud.atQuestGiver ? null : <p className="hb-story-far">Walk up to {giver.name} first. H brings you home.</p>;

  return (
    <section className={`hb-story-card is-${status}`} aria-label={`Quest: ${quest.title}`}>
      <h3>📖 {quest.title}</h3>

      {status === 'locked' && <p className="hb-story-line">Come back at level {getRequiredLevel(quest)} for the next part of the story.</p>}

      {status === 'active' && (
        <p className="hb-story-line">
          <strong>Under way:</strong> {describeObjective(hud.storyQuests, act)}
        </p>
      )}

      {status === 'offered' && (
        <>
          <blockquote>{quest.offer}</blockquote>
          <div className="hb-story-foot">
            <span>
              +{getQuestXp(quest)} XP · pick 1 of 3 rewards
            </span>
            <button type="button" className="hb-mini-btn hb-claim-btn" disabled={!hud.atQuestGiver} onClick={onAcceptQuest}>
              I’ll do it
            </button>
          </div>
          {farHint}
        </>
      )}

      {status === 'ready' && (
        <>
          <blockquote>{quest.thanks}</blockquote>
          {quest.gifts && (
            <>
              <h4>Who gets the lantern?</h4>
              <div className="hb-story-gifts" role="radiogroup" aria-label="Who gets the lantern?">
                {quest.gifts.map((gift) => (
                  <button
                    key={gift.id}
                    type="button"
                    role="radio"
                    aria-checked={choice.gift === gift.id}
                    className={`hb-story-pick ${choice.gift === gift.id ? 'is-picked' : ''}`}
                    onClick={() => setPicked({ ...choice, gift: gift.id })}
                  >
                    <strong>{gift.label}</strong>
                    <span>{gift.effect}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <h4>Choose one</h4>
          <div className="hb-story-rewards" role="radiogroup" aria-label="Choose a reward">
            {createQuestRewards(quest, hud.classId, hud.level).map((reward, i) => (
              <button
                key={reward.kind === 'item' ? reward.item.id : 'purse'}
                type="button"
                role="radio"
                aria-checked={choice.reward === i}
                className={`hb-story-pick ${choice.reward === i ? 'is-picked' : ''}`}
                onClick={() => setPicked({ ...choice, reward: i })}
              >
                {reward.kind === 'item' ? (
                  <ItemTooltip item={reward.item} classId={hud.classId} equipped={hud.equipped} equippedInSlot={hud.equipped[reward.item.slot]} />
                ) : (
                  <>
                    <strong>A full pouch</strong>
                    <span>
                      ✨ {reward.purse.dust} Dust
                      {reward.purse.brass > 0 && ` · ⚙️ ${reward.purse.brass} Brass`}
                      {reward.purse.rune && ' · a random rune'}
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
          <div className="hb-story-foot">
            <span>+{getQuestXp(quest)} XP</span>
            <button
              type="button"
              className="hb-mini-btn hb-claim-btn"
              disabled={!hud.atQuestGiver || choice.reward === undefined || (quest.gifts !== undefined && !choice.gift)}
              onClick={() => choice.reward !== undefined && onFinishQuest(choice.reward, choice.gift)}
            >
              Take it
            </button>
          </div>
          {farHint}
        </>
      )}
    </section>
  );
}
