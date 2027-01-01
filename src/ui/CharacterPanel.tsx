import { useEffect, useRef, useState } from 'react';
import { RARITY_META, SLOT_ICONS, SLOT_LABELS } from '../data/items';
import { ENCHANT_DUST_COST, getSalvageDustValue } from '../sim/loot';
import { evaluateItemUpgrade } from '../sim/stats';
import type { GearItem, GearSlot, HeroHudSnapshot } from '../sim/types';
import { ItemTooltip } from './ItemTooltip';

interface CharacterPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onEquipFromBag: (itemId: string) => void;
  onSalvageItem: (itemId: string) => void;
  onSalvageJunk: () => void;
  onSalvageDowngrades: () => void;
  onToggleLock: (itemId: string) => void;
  onOpenStash: () => void;
  onEnchantSlot: (slot: GearSlot) => void;
}

interface HoveredItemState {
  item: GearItem;
  source: 'equipped' | 'bag';
  anchorTop: number;
}

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];

export function CharacterPanel({
  hud,
  onClose,
  onEquipFromBag,
  onSalvageItem,
  onSalvageJunk,
  onSalvageDowngrades,
  onToggleLock,
  onOpenStash,
  onEnchantSlot,
}: CharacterPanelProps) {
  const [hovered, setHovered] = useState<HoveredItemState | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const lockSet = new Set(hud.lockedItemIds);

  const junkCount = hud.bag.filter(
    (i) => !lockSet.has(i.id) && (i.rarity === 'common' || i.rarity === 'uncommon'),
  ).length;
  const upgradeCount = hud.bag.filter(
    (item) => evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId).verdict === 'upgrade',
  ).length;
  const downgradeCount = hud.bag.filter(
    (item) => !lockSet.has(item.id) && evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId).verdict !== 'upgrade',
  ).length;

  // Clear hover if the inspected item was equipped/salvaged out of existence
  useEffect(() => {
    if (!hovered) return;
    const exists =
      hovered.source === 'bag'
        ? hud.bag.some((i) => i.id === hovered.item.id)
        : Object.values(hud.equipped).some((i) => i?.id === hovered.item.id);
    if (!exists) setHovered(null);
  }, [hovered, hud.bag, hud.equipped]);

  const inspectItem = (item: GearItem, source: 'equipped' | 'bag', targetEl: HTMLElement) => {
    const rect = targetEl.getBoundingClientRect();
    const maxTop = Math.max(132, window.innerHeight - 365);
    const clampedTop = Math.max(132, Math.min(rect.top - 12, maxTop));
    setHovered({ item, source, anchorTop: clampedTop });
  };

  return (
    <>
      <aside ref={drawerRef} className="hb-drawer hb-drawer-left hb-char-drawer" aria-label="Character & Gear">
        <div className="hb-drawer-head">
          <div>
            <h2>Character &amp; Gear</h2>
            <p className="hb-drawer-sub">
              Lv {hud.level} {hud.name} · Universal Gear · Smart Loot
            </p>
          </div>
          <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Character Panel">
            ✕
          </button>
        </div>

        <div className="hb-drawer-scroll">
          <section className="hb-paperdoll">
            {SLOTS.map((slot) => {
              const item = hud.equipped[slot];
              const rarityClass = item ? `rarity-${item.rarity}` : 'rarity-empty';
              return (
                <div
                  key={slot}
                  className={`hb-gear-row ${rarityClass} ${hovered?.item.id === item?.id ? 'is-inspected' : ''}`}
                  onMouseEnter={(e) => item && inspectItem(item, 'equipped', e.currentTarget)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div className={`hb-gear-icon-box ${rarityClass}`}>
                    <img src={item?.icon ?? SLOT_ICONS[slot]} alt={SLOT_LABELS[slot]} />
                    {item?.enchanted && <span className="hb-enchant-pip">✦</span>}
                  </div>
                  <div className="hb-gear-meta">
                    <div className="hb-gear-slot-tag">{SLOT_LABELS[slot]}</div>
                    <div
                      className="hb-gear-name"
                      style={{ color: item ? RARITY_META[item.rarity].color : '#8d8476' }}
                    >
                      {item ? item.name : 'Empty Slot'}
                    </div>
                  </div>
                  {item && (
                    <button
                      type="button"
                      className="hb-mini-btn"
                      disabled={hud.hearthDust < ENCHANT_DUST_COST || item.enchanted}
                      onClick={() => onEnchantSlot(slot)}
                      title={
                        item.enchanted
                          ? 'Already Hearth-Enchanted'
                          : `Enchant with Hearth Dust (${ENCHANT_DUST_COST} Dust)`
                      }
                    >
                      {item.enchanted ? '✦ Lit' : `✦ ${ENCHANT_DUST_COST}`}
                    </button>
                  )}
                </div>
              );
            })}
          </section>

          <section className="hb-stat-grid">
            <div>
              <span>Power</span>
              <strong>{hud.stats.power}</strong>
            </div>
            <div>
              <span>Vitality</span>
              <strong>{hud.stats.vitality}</strong>
            </div>
            <div>
              <span>Crit</span>
              <strong>{hud.stats.critPct}%</strong>
            </div>
            <div>
              <span>Haste</span>
              <strong>{hud.stats.hastePct}%</strong>
            </div>
            <div>
              <span>Speed</span>
              <strong>+{hud.stats.moveSpeedPct}%</strong>
            </div>
            <div>
              <span>Magic Find</span>
              <strong className="hb-gold-val">+{hud.stats.magicFindPct}%</strong>
            </div>
          </section>

          <section className="hb-bag-section">
            <div className="hb-bag-head">
              <span>
                Backpack ({hud.bagCount}/{hud.bagMax}) · <strong>✨ {hud.hearthDust} Dust</strong>
                {upgradeCount > 0 && <span className="hb-bag-upgrade-pill">▲ {upgradeCount}</span>}
              </span>
              <button
                type="button"
                className="hb-mini-btn"
                onClick={onOpenStash}
                title="Open 48-Slot Campfire Vault (V)"
              >
                📦 Vault ({hud.stash.length})
              </button>
            </div>

            <div className="hb-bag-actions">
              <button
                type="button"
                className="hb-mini-btn"
                disabled={junkCount === 0}
                onClick={onSalvageJunk}
                title="Salvage unlocked Common & Uncommon items"
              >
                Salvage Junk {junkCount > 0 ? `(${junkCount})` : ''}
              </button>
              <button
                type="button"
                className="hb-mini-btn hb-salvage-down-btn"
                disabled={downgradeCount === 0}
                onClick={onSalvageDowngrades}
                title="Salvage all unlocked non-upgrade items (keeps Upgrades & 🔒 Locked items!)"
              >
                Salvage ↓ {downgradeCount > 0 ? `(${downgradeCount})` : ''}
              </button>
            </div>

            {hud.bag.length === 0 ? (
              <div className="hb-bag-empty">Defeat mobs, shrines, or Mini-Bosses for Smart-Loot drops!</div>
            ) : (
              <div className="hb-bag-grid" role="list" aria-label="Backpack Loot Grid">
                {hud.bag.map((item) => {
                  const up = evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId);
                  const isUp = up.verdict === 'upgrade';
                  const isLocked = lockSet.has(item.id);
                  return (
                    <div
                      key={item.id}
                      role="listitem"
                      className={`hb-bag-tile rarity-${item.rarity} ${isUp ? 'is-upgrade' : ''} ${isLocked ? 'is-locked' : ''} ${hovered?.item.id === item.id ? 'is-inspected' : ''}`}
                      onMouseEnter={(e) => inspectItem(item, 'bag', e.currentTarget)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={(e) => inspectItem(item, 'bag', e.currentTarget)}
                      onBlur={() => setHovered(null)}
                      onClick={(e) => {
                        if (e.shiftKey) onToggleLock(item.id);
                        else onEquipFromBag(item.id);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        onSalvageItem(item.id);
                      }}
                      tabIndex={0}
                      aria-label={`${item.name} iLvl ${item.itemLevel}${isLocked ? ' locked' : ''}${isUp ? ` +${up.percentDelta}% upgrade` : ''}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onEquipFromBag(item.id);
                        }
                      }}
                    >
                      <img src={item.icon} alt={item.name} />
                      {isUp && (
                        <span className="hb-bag-up-badge">
                          {up.isEmptySlot ? '▲NEW' : `▲+${up.percentDelta}%`}
                        </span>
                      )}
                      {isLocked && <span className="hb-bag-lock-pip" title="Locked (Shift+Click to unlock)">🔒</span>}
                      <span className="hb-bag-ilvl">{item.itemLevel}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </aside>

      {/* Detached Side-Flyout Inspector: never alters drawer scrollHeight or clips at bottom! */}
      {hovered && (
        <div
          className="hb-inspector-flyout"
          style={{ top: `${hovered.anchorTop}px` }}
          role="region"
          aria-label="Inspected Item Stats"
        >
          <ItemTooltip
            item={hovered.item}
            classId={hud.classId}
            equippedInSlot={hovered.source === 'bag' ? hud.equipped[hovered.item.slot] : undefined}
            actionHint={
              hovered.source === 'bag'
                ? lockSet.has(hovered.item.id)
                  ? '🔒 Locked · Left-Click Equip · Shift+Click Unlock'
                  : `Left-Click Equip · Right-Click Salvage (+${getSalvageDustValue(hovered.item)} Dust) · Shift+Click 🔒 Lock`
                : 'Currently Equipped'
            }
          />
        </div>
      )}
    </>
  );
}
