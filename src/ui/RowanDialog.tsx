import { SLOT_ICONS, SLOT_LABELS } from '../data/items';
import { GAMBLE_SLOT_COSTS, WORLD_TIERS } from '../sim/difficulty';
import type { GearSlot, HeroHudSnapshot, WorldTier } from '../sim/types';
import { ItemTooltip } from './ItemTooltip';

interface RowanDialogProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onGambleSlot: (slot: GearSlot) => void;
  onSetWorldTier: (tier: WorldTier) => void;
}

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];
const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];

export function RowanDialog({ hud, onClose, onGambleSlot, onSetWorldTier }: RowanDialogProps) {
  const loreLine =
    hud.quest.step === 1
      ? '“Welcome back to the fire, traveler! Light the Outskirts Waystone to the northeast first—then delve into the two burrows.”'
      : hud.quest.step === 2
        ? `“Marcus’s Serpent Gate wants two Hearth Shards, one from The Mossy Burrow and one from Thornback Hollow, and a quieter wood besides. ${hud.quest.gateKills} of ${hud.quest.gateKillsRequired} foes so far.”`
        : hud.quest.step === 3
          ? '“The Serpent Gate stands open! Keep your Q Hearth Flask topped off and step out of Marcus’s 3-second Enrage Rattle!”'
          : '“You silenced Marcus De Rattlesnake! Crank up Adventurer or Heroic World Tier below for scaled enemies and double Epic odds!”';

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

      <section className="hb-rowan-section">
        <h3>Act 1 World Tier (Starts Fresh Scaled Expedition)</h3>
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
              equippedInSlot={hud.equipped[hud.lastGambledItem.slot]}
              actionHint="Press C to equip or salvage from your Backpack."
            />
          </div>
        )}
      </section>
    </aside>
  );
}
