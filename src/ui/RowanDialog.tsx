import { SLOT_ICONS, SLOT_LABELS } from '../data/items';
import { QUEST_GIVERS } from '../data/storyQuests';
import { GAMBLE_SLOT_COSTS, WORLD_TIERS } from '../sim/difficulty';
import type { GearSlot, HeroHudSnapshot, WorldTier } from '../sim/types';
import { HelpTip } from './HelpTip';
import { ItemTooltip } from './ItemTooltip';
import { StoryQuestCard, type StoryQuestActions } from './StoryQuestCard';

interface RowanDialogProps extends StoryQuestActions {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onGambleSlot: (slot: GearSlot) => void;
  onSetWorldTier: (tier: WorldTier) => void;
}

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];
const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];

type Quest = HeroHudSnapshot['quest'];

function getPinewoodLine(quest: Quest): string {
  switch (quest.step) {
    case 1:
      return '“Welcome back to the fire, traveler! Light the Outskirts Waystone to the northeast first—then delve into the two burrows.”';
    case 2:
      return `“Marcus’s Serpent Gate wants two Hearth Shards, one from The Mossy Burrow and one from Thornback Hollow, and a quieter wood besides. ${quest.gateKills} of ${quest.gateKillsRequired} foes so far.”`;
    case 3:
      return '“The Serpent Gate stands open! Keep your Q Hearth Flask topped off and step out of Marcus’s 3-second Enrage Rattle!”';
    default:
      return '“You silenced Marcus De Rattlesnake! Crank up Adventurer or Heroic World Tier below for scaled enemies and double Epic odds!”';
  }
}

function getRuinsLine(quest: Quest): string {
  switch (quest.step) {
    case 1:
      return '“Mind the planks, traveler, they’re older than my kettle. Light the Causeway Waystone to the northeast, and we’ll have a way back to dry feet.”';
    case 2:
      return quest.gateReady
        ? '“That’s the seals and the road both seen to. Go and try the Belfry Gate, out east. …You might salute first. I’ve heard honking.”'
        : `“Three Bell Seals hold the Belfry shut: one in the Clockwork Cistern, one in the Mire-Lantern Grotto, one in the Drowned Scriptorium. That’s ${quest.miniBossesSlain} of ${quest.miniBossesRequired}. The road wants quieting too: ${quest.gateKills} of ${quest.gateKillsRequired} foes so far.”`;
    case 3:
      return '“Hear that? The Belfry’s open. Hop the Bellkeeper’s rings as they reach you, and break his chime pylons before you waste your strength on him.”';
    default:
      return '“Listen to that. Nothing at all! The Bellkeeper’s quiet, and the kettle’s on. Try a harder World Tier below if you miss the noise.”';
  }
}

function getCoastLine(quest: Quest): string {
  if (quest.step === 1)
    return '“Smell that? Salt, sun, and not a bell for miles. Light the waystone out on the Driftwood Piers, northeast of here. And mind the tide, traveler: it comes in every minute, whether you’re finished or not.”';
  if (quest.step === 2)
    return `“Somebody pulled the lighthouse’s three lenses and hid them: one in the Sea-Glass Grotto, one up the old Signal Tower, one in the Barnacle Drydock. You have ${quest.miniBossesSlain} of ${quest.miniBossesRequired}. And it’s ${quest.gateKills} of ${quest.gateKillsRequired} foes before anyone dares open that gate.”`;
  if (quest.step === 3)
    return '“The gate’s open. They call him the Old Barnacle King. Break his buoys first, stand in the green when the floor turns blue, and don’t look straight into the lamp.”';
  return '“Look at it turn. I’d forgotten what that looked like. …Sit down a minute, traveler. Nothing’s on fire.”';
}

export function RowanDialog({ hud, onClose, onGambleSlot, onSetWorldTier, ...questActions }: RowanDialogProps) {
  const loreLine = hud.actNumber === 3 ? getCoastLine(hud.quest) : hud.actNumber === 2 ? getRuinsLine(hud.quest) : getPinewoodLine(hud.quest);

  return (
    <aside className="hb-drawer hb-drawer-right hb-rowan-drawer" aria-label="Kettle-Keeper Rowan">
      <div className="hb-drawer-head">
        <div>
          <h2>💬 Kettle-Keeper Rowan</h2>
          <p className="hb-drawer-sub">
            Campfire Quartermaster · <strong>✨ {hud.hearthDust} Hearth Dust</strong>
          </p>
        </div>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Rowan Dialog">
          ✕
        </button>
      </div>

      <blockquote className="hb-rowan-quote">{loreLine}</blockquote>

      {QUEST_GIVERS[hud.actNumber].id === 'rowan' && <StoryQuestCard hud={hud} {...questActions} />}

      <section className="hb-rowan-section">
        <h3>World Tier (Starts a Fresh Expedition)</h3>
        <HelpTip topic="tiers" />
        <div className="hb-tier-grid">
          {TIERS.map((tierId) => {
            const t = WORLD_TIERS[tierId];
            const active = hud.worldTier === tierId;
            return (
              <button
                key={tierId}
                type="button"
                className={`hb-tier-card ${active ? 'is-active' : ''}`}
                onClick={() => onSetWorldTier(tierId)}
              >
                <strong>{t.badge}</strong>
                <span>{t.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="hb-rowan-section">
        <h3>🎲 Mystery Relic Gamble (Smart-Loot + High Epic Odds)</h3>
        <HelpTip topic="relics" />
        <p className="hb-rowan-hint">
          Pick a slot to roll level-scaled gear ({hud.worldTier === 'heroic' ? 'Heroic 2× Epic odds!' : 'Boosted Rare & Chase Epic odds'}).
        </p>
        <div className="hb-gamble-grid">
          {SLOTS.map((slot) => {
            const cost = GAMBLE_SLOT_COSTS[slot];
            const canAfford = hud.hearthDust >= cost;
            return (
              <button
                key={slot}
                type="button"
                className="hb-gamble-btn"
                disabled={!canAfford}
                onClick={() => onGambleSlot(slot)}
              >
                <img src={SLOT_ICONS[slot]} alt={SLOT_LABELS[slot]} />
                <strong>{SLOT_LABELS[slot]}</strong>
                <span>✨ {cost} Dust</span>
              </button>
            );
          })}
        </div>

        {hud.lastGambledItem && (
          <div className="hb-gamble-result">
            <div className="hb-gamble-result-label">Latest Mystery Roll (Sent to Gear/Backpack):</div>
            <ItemTooltip
              item={hud.lastGambledItem}
              classId={hud.classId}
              equipped={hud.equipped}
              equippedInSlot={hud.equipped[hud.lastGambledItem.slot]}
              actionHint="Press C to equip or salvage from your Backpack."
            />
          </div>
        )}
      </section>
    </aside>
  );
}
