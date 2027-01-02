import { EPIC_LOOKS } from '../data/epicLooks';
import { PASSIVE_TEXTS, SLOT_LABELS } from '../data/items';
import { CLASSES } from '../data/classes';
import { getEffectiveItemStats, HEARTH_RUNE_MAP } from '../sim/forging';
import { compareItemStats, computeItemDpsScore, evaluateItemUpgrade, formatStatValue, getStatLabel } from '../sim/stats';
import { getSwapPowers } from '../sim/swapWords';
import { getItemLook, getLookClass, getSetProgress, getSpellPower, NAMED_RARE_MAP, SET_MAP } from '../sim/relics';
import type { ClassId, EquipmentMap, GearItem, GearSlot, StatKey } from '../sim/types';

interface ItemTooltipProps {
  item: GearItem;
  classId: ClassId;
  equippedInSlot?: GearItem | null;
  /** Everything worn, to show how far along a set is. */
  equipped?: EquipmentMap;
  actionHint?: string;
}

export function ItemTooltip({ item, classId, equippedInSlot, equipped, actionHint }: ItemTooltipProps) {
  const rarity = getItemLook(item);
  const effStats = getEffectiveItemStats(item);
  const statEntries = Object.entries(effStats) as Array<[StatKey, number]>;
  const showCompare = equippedInSlot !== undefined && equippedInSlot?.id !== item.id;
  const deltas = showCompare ? compareItemStats(item, equippedInSlot ?? null) : [];
  const evalUpgrade = showCompare ? evaluateItemUpgrade(item, equippedInSlot ?? null, classId, equipped) : null;
  const swap = showCompare && equipped ? getSwapPowers(item, equipped, classId) : { won: [], lost: [] };
  const itemScore = computeItemDpsScore(item, classId);
  const forgeRank = item.forgeRank ?? 0;
  const power = item.spellPower ? NAMED_RARE_MAP[item.spellPower] : undefined;
  const passive = (item.passiveId && PASSIVE_TEXTS[item.passiveId]) ?? item.passiveText;
  const runeDef = item.runeId ? HEARTH_RUNE_MAP[item.runeId] : null;

  return (
    <div className={`hb-item-card rarity-${item.rarity} ${getLookClass(item)}`}>
      <div className="hb-item-card-head">
        <span className="hb-item-card-name" style={{ color: rarity.color }}>
          {item.name}
          {forgeRank > 0 && <span className="hb-item-forge-tag"> +{forgeRank}</span>}
        </span>
        <span className="hb-item-card-ilvl">Item Lv {item.itemLevel}</span>
      </div>
      <div className="hb-item-card-sub">
        <span>
          {rarity.label} {SLOT_LABELS[item.slot]}
        </span>
        <span title="How much this piece helps your class, in one number">Score {itemScore}</span>
      </div>

      <ul className="hb-item-stat-list">
        {statEntries.map(([key, value]) => (
          <li key={key}>
            +{formatStatValue(key, value)} {getStatLabel(key)}
          </li>
        ))}
      </ul>

      {item.enchantLabel && <div className="hb-item-enchant">✦ {item.enchantLabel}</div>}
      {item.masterworkLabel && <div className="hb-item-enchant">★ {item.masterworkLabel}</div>}
      {runeDef && (
        <div className="hb-item-rune" style={{ color: runeDef.color }}>
          {runeDef.icon} {runeDef.name}: {runeDef.summary}
        </div>
      )}
      {passive && <div className="hb-item-passive">{passive}</div>}
      {item.rarity === 'epic' && item.passiveId && EPIC_LOOKS[item.passiveId] && <div className="hb-item-look">👁 {EPIC_LOOKS[item.passiveId].text}</div>}
      {power && (
        <div className={`hb-item-power ${getSpellPower(item, classId) ? '' : 'is-off'}`}>
          ✦ {power.text}
          {!getSpellPower(item, classId) && <em> Only works for the {CLASSES[power.classId].name}.</em>}
        </div>
      )}
      {item.setId && <SetLines item={item} equipped={equipped} />}
      {item.sourceLabel && <div className="hb-item-source">{item.sourceLabel}</div>}

      {showCompare && evalUpgrade && (
        <div className="hb-item-deltas">
          <div className={`hb-upgrade-banner is-${evalUpgrade.verdict}`}>
            <strong>
              {evalUpgrade.isEmptySlot
                ? '▲ Nothing worn here yet'
                : evalUpgrade.verdict === 'upgrade'
                  ? `▲ ${evalUpgrade.percentDelta}% better for your ${CLASSES[classId].name}`
                  : evalUpgrade.verdict === 'downgrade'
                    ? `▼ ${-evalUpgrade.percentDelta}% worse for your ${CLASSES[classId].name}`
                    : '◆ Just as good'}
            </strong>
            <span>
              Score {evalUpgrade.candidateScore}, now {evalUpgrade.equippedScore}
            </span>
          </div>
          <div className="hb-item-deltas-title">
            {equippedInSlot ? `Instead of ${equippedInSlot.name}` : 'The slot is empty'}
          </div>
          {swap.lost.length > 0 && <p className="hb-swap-lost">You would lose {swap.lost.join(', ')}.</p>}
          {swap.won.length > 0 && <p className="hb-swap-won">You would gain {swap.won.join(', ')}.</p>}
          {deltas.length === 0 ? (
            <span className="delta-neutral">No stat change</span>
          ) : (
            <div className="hb-delta-chips">
              {deltas.map((d) => (
                <span key={d.key} className={d.delta > 0 ? 'delta-up' : 'delta-down'}>
                  {d.formatted}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {actionHint && <div className="hb-item-hint">{actionHint}</div>}
    </div>
  );
}

/** The set an item belongs to: which pieces are worn, and which bonuses are lit. */
function SetLines({ item, equipped }: { item: GearItem; equipped?: EquipmentMap }) {
  const set = item.setId ? SET_MAP[item.setId] : undefined;
  if (!set) return null;
  const worn = equipped ? (getSetProgress(equipped).find((p) => p.set.id === set.id)?.worn ?? []) : [];
  return (
    <div className="hb-item-set">
      <strong>
        {set.icon} {set.name} ({worn.length}/4)
      </strong>
      <ul>
        {(Object.entries(set.pieces) as Array<[GearSlot, string]>).map(([slot, name]) => (
          <li key={slot} className={worn.includes(slot) ? 'is-worn' : ''}>
            {name}
          </li>
        ))}
      </ul>
      <p className={worn.length >= 2 ? 'is-lit' : ''}>
        2 pieces:{' '}
        {(Object.entries(set.twoStats) as Array<[StatKey, number]>).map(([key, value]) => `+${formatStatValue(key, value)} ${getStatLabel(key)}`).join(', ')}
      </p>
      <p className={worn.length >= 4 ? 'is-lit' : ''}>4 pieces: {set.fourText}</p>
    </div>
  );
}
