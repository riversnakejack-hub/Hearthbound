import { CLASS_ORIGIN_QUESTS, CLASS_QUEST_ORDER } from '../data/classQuests';
import { CLASSES } from '../data/classes';
import { QUEST_GIVERS, STORY_QUESTS, type StoryQuest } from '../data/storyQuests';
import { describeClassQuestStep, getClassQuestStatus } from '../sim/classQuests';
import { describeObjective, getCurrentQuest, getQuestStatus, getRequiredLevel, type StoryQuestStatus } from '../sim/storyQuests';
import { ACT_IDS, type ActId, type HeroHudSnapshot } from '../sim/types';
import { HelpTip } from './HelpTip';

interface QuestLogPanelProps {
  hud: HeroHudSnapshot;
  onAcceptClassQuest: () => void;
  onClaimClassQuest: () => void;
  onClose: () => void;
}

const ACT_STORIES: Record<ActId, string> = { 1: 'Act 1 · Rowan’s lost lanterns', 2: 'Act 2 · Why Orin stayed', 3: 'Act 3 · The light across the bay' };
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

export function QuestLogPanel({ hud, onAcceptClassQuest, onClaimClassQuest, onClose }: QuestLogPanelProps) {
  const known = ACT_IDS.filter((act) => (act === 1 || hud.actNumber >= act || (act === 2 && hud.act1Completed)) && STORY_QUESTS.some((q) => q.act === act));
  // The act the hero stands in comes first
  const acts = [...known].sort((a, b) => Number(b === hud.actNumber) - Number(a === hud.actNumber));
  const activeClassQuest = CLASS_ORIGIN_QUESTS[hud.classId];
  const classStatus = getClassQuestStatus(hud.classQuests, hud.classId, hud.level);
  const classEntry = hud.classQuests[hud.classId];
  const classStepText = describeClassQuestStep(hud.classQuests, hud.classId);

  const origin = (
    <section className={`hb-class-quest-box is-${classStatus}`} aria-label="Class Origin Quest">
      <div className="hb-class-quest-head">
        <strong>✨ {CLASSES[hud.classId].name} Origin · {activeClassQuest.title}</strong>
        <span className="hb-class-quest-badge">
          {classStatus === 'done'
            ? '✓ Complete'
            : classStatus === 'ready'
              ? '★ Ready to Claim!'
              : classStatus === 'active'
                ? `Ch. ${Math.min(3, (classEntry?.stage ?? 0) + 1)} / 3`
                : classStatus === 'offered'
                  ? 'Available'
                  : `Lv ${activeClassQuest.unlockLevel}`}
        </span>
      </div>
      <p className="hb-class-quest-lore">{activeClassQuest.backstory}</p>

      {classStatus === 'locked' && (
        <p className="hb-class-quest-obj">Unlocks at Level {activeClassQuest.unlockLevel} · Reward: {activeClassQuest.weaponLookName}</p>
      )}

      {classStatus === 'offered' && (
        <>
          <p className="hb-log-words">{activeClassQuest.offerQuote}</p>
          <div className="hb-class-quest-foot">
            <span>Reward: ✨ +{activeClassQuest.dustReward} Dust &amp; Weapon Look</span>
            <button type="button" className="hb-mini-btn hb-claim-btn" onClick={onAcceptClassQuest}>
              Begin Origin Quest
            </button>
          </div>
        </>
      )}

      {classStatus === 'active' && (
        <p className="hb-class-quest-obj">
          <strong>{activeClassQuest.chapters[classEntry?.stage ?? 0]?.title}:</strong> {classStepText}
        </p>
      )}

      {classStatus === 'ready' && (
        <>
          <p className="hb-log-words">{activeClassQuest.epilogue}</p>
          <div className="hb-class-quest-foot">
            <span>Unlocks: {activeClassQuest.weaponLookName}</span>
            <button type="button" className="hb-mini-btn hb-claim-btn" onClick={onClaimClassQuest}>
              ✨ Claim Weapon Look
            </button>
          </div>
        </>
      )}

      {classStatus === 'done' && (
        <p className="hb-class-quest-obj">
          ✓ Unlocked <strong>{activeClassQuest.weaponLookName}</strong> in Wardrobe (<code>C → ✨ Wardrobe</code>).
        </p>
      )}

      <div className="hb-class-quest-tally">
        {CLASS_QUEST_ORDER.map((cid) => {
          const done = hud.classQuests[cid]?.completed === true;
          return (
            <span key={cid} className={done ? 'is-done' : ''}>
              {done ? '✓' : '○'} {CLASSES[cid].name}
            </span>
          );
        })}
      </div>
    </section>
  );

  const evening = hud.eveningPlans.length > 0 && (
    <section className="hb-near" aria-label="Good for an evening">
      <h3>Good for an evening</h3>
      {hud.eveningPlans.map((plan) => (
        <div key={plan.name}>
          <span aria-hidden="true">{plan.icon}</span>
          <p>
            <strong>{plan.name}</strong>
            <em>{plan.how}</em>
          </p>
        </div>
      ))}
    </section>
  );
  const near = hud.nearGoals.length > 0 && (
    <section className="hb-near" aria-label="Nearly there">
      <h3>Nearly there</h3>
      {hud.nearGoals.map((g) => (
        <div key={g.name}>
          <span aria-hidden="true">{g.icon}</span>
          <p>
            <strong>{g.name}</strong>
            <em>{g.how}</em>
          </p>
          <b>{g.need === 100 ? `${g.have}%` : `${g.have} / ${g.need}`}</b>
          <i style={{ width: `${Math.round((g.have / g.need) * 100)}%` }} />
        </div>
      ))}
    </section>
  );

  const renderAct = (act: ActId) => {
    const quests = STORY_QUESTS.filter((q) => q.act === act);
    // They are told one after the other, so of those to come only the next one is shown
    const firstLocked = quests.findIndex((q) => getQuestStatus(hud.storyQuests, q, hud.level) === 'locked');
    const shown = firstLocked < 0 ? quests : quests.slice(0, firstLocked + 1);
    return (
      <section key={act} className="hb-log-act">
        <h3>
          {ACT_STORIES[act]}
          <span>
            {quests.filter((q) => hud.storyQuests.done.includes(q.id)).length}/{quests.length}
          </span>
        </h3>
        <ol>
          {shown.map((quest) => {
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
        {shown.length < quests.length && <p className="hb-log-more">… and {quests.length - shown.length} more after that.</p>}
      </section>
    );
  };

  // The story at hand comes first, then what can be started, then what is nearly there. Something to collect goes before all of it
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

      {classStatus === 'ready' && origin}
      {getCurrentQuest(hud.storyQuests, hud.actNumber) ? null : evening}
      {acts.slice(0, 1).map(renderAct)}
      {(classStatus === 'offered' || classStatus === 'active') && origin}
      {getCurrentQuest(hud.storyQuests, hud.actNumber) ? evening : null}
      {near}
      {acts.slice(1).map(renderAct)}
      {(classStatus === 'locked' || classStatus === 'done') && origin}
    </aside>
  );
}
