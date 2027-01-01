import { RARITY_META, SLOT_LABELS } from '../data/items';
import { getEffectiveItemStats, HEARTH_RUNE_MAP } from '../sim/forging';
import { compareItemStats, computeItemDpsScore, evaluateItemUpgrade, formatStatValue, getStatLabel } from '../sim/stats';
import type { ClassId, GearItem, StatKey } from '../sim/types';

interface ItemTooltipProps {
  item: GearItem;
  classId: ClassId;
  equippedInSlot?: GearItem | null;
  actionHint?: string;
}

export function ItemTooltip({ item, classId, equippedInSlot, actionHint }: ItemTooltipProps) {
  const rarity = RARITY_META[item.rarity];
  const effStats = getEffectiveItemStats(item);
  const statEntries = Object.entries(effStats) as Array<[StatKey, number]>;
  const showCompare = equippedInSlot !== undefined && equippedInSlot?.id !== item.id;
  const deltas = showCompare ? compareItemStats(item, equippedInSlot ?? null) : [];
  const evalUpgrade = showCompare ? evaluateItemUpgrade(item, equippedInSlot ?? null, classId) : null;
  const itemScore = computeItemDpsScore(item, classId);
  const forgeRank = item.forgeRank ?? 0;
  const runeDef = item.runeId ? HEARTH_RUNE_MAP[item.runeId] : null;

  return (
    <div className={`hb-item-card rarity-${item.rarity}`}>
      <div className="hb-item-card-head">
        <span className="hb-item-card-name" style={{ color: rarity.color }}>
          {item.name}
          {forgeRank > 0 && <span className="hb-item-forge-tag"> +{forgeRank}</span>}
        </span>
        <span className="hb-item-card-ilvl">iLvl {item.itemLevel}</span>
      </div>
      <div className="hb-item-card-sub">
        <span>
          {rarity.label} {SLOT_LABELS[item.slot]}
        </span>
        <span>DPS Score {itemScore}</span>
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
      {item.passiveText && <div className="hb-item-passive">{item.passiveText}</div>}
      {item.sourceLabel && <div className="hb-item-source">{item.sourceLabel}</div>}

      {showCompare && evalUpgrade && (
        <div className="hb-item-deltas">
          <div className={`hb-upgrade-banner is-${evalUpgrade.verdict}`}>
            <strong>
              {evalUpgrade.isEmptySlot
                ? '▲ +100% Upgrade (Empty Slot)'
                : evalUpgrade.verdict === 'upgrade'
                  ? `▲ +${evalUpgrade.percentDelta}% DPS Upgrade`
                  : evalUpgrade.verdict === 'downgrade'
                    ? `▼ ${evalUpgrade.percentDelta}% DPS Downgrade`
                    : '◆ 0% Sidegrade'}
            </strong>
            <span>
              {evalUpgrade.candidateScore} vs {evalUpgrade.equippedScore} · {evalUpgrade.priorityLabel}
            </span>
          </div>
          <div className="hb-item-deltas-title">
            {equippedInSlot ? `vs. ${equippedInSlot.name}` : 'Empty Slot — Direct Upgrade'}
          </div>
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
