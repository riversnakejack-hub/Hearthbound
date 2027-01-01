import { useEffect, useRef, useState } from 'react';
import { ALL_LOOKS, ALL_LOOK_IDS } from '../data/epicLooks';
import { SLOT_ICONS, SLOT_LABELS } from '../data/items';
import { ENCHANT_DUST_COST, getSalvageDustValue } from '../sim/loot';
import { evaluateItemUpgrade } from '../sim/stats';
import { getItemLook, getLookClass, getRunePairs, getSetProgress, isCollectible } from '../sim/relics';
import type { GearItem, GearSlot, HeroHudSnapshot, LookId } from '../sim/types';
import { HelpTip } from './HelpTip';
import { InspectorFlyout } from './InspectorFlyout';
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
  onSetLooks: (on: boolean) => void;
  onSetTransmog: (slot: GearSlot, lookId: LookId | 'none' | null) => void;
  onClearTransmog: () => void;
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
  onSetLooks,
  onSetTransmog,
  onClearTransmog,
}: CharacterPanelProps) {
  const [tab, setTab] = useState<'gear' | 'wardrobe'>('gear');
  const [wardrobeSlot, setWardrobeSlot] = useState<GearSlot>('chest');
  const [hovered, setHovered] = useState<HoveredItemState | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const lockSet = new Set(hud.lockedItemIds);
  const unlockedSet = new Set(hud.unlockedTransmogs);
  const hexCss = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

  const junkCount = hud.bag.filter(
    (i) => !lockSet.has(i.id) && (i.rarity === 'common' || i.rarity === 'uncommon'),
  ).length;
  const upgradeCount = hud.bag.filter(
    (item) => evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId, hud.equipped).verdict === 'upgrade',
  ).length;
  const downgradeCount = hud.bag.filter(
    (item) => !lockSet.has(item.id) && !isCollectible(item) && evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId, hud.equipped).verdict !== 'upgrade',
  ).length;

  const sets = getSetProgress(hud.equipped);
  const pairs = getRunePairs(new Set(Object.values(hud.equipped).flatMap((i) => (i?.runeId ? [i.runeId] : []))));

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

        <div className="hb-tab-strip hb-tab-two" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'gear'}
            className={`hb-tab-btn ${tab === 'gear' ? 'is-active' : ''}`}
            onClick={() => setTab('gear')}
          >
            Gear &amp; Bag
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'wardrobe'}
            className={`hb-tab-btn ${tab === 'wardrobe' ? 'is-active' : ''}`}
            onClick={() => {
              setTab('wardrobe');
              setHovered(null);
            }}
          >
            ✨ Wardrobe ({hud.unlockedTransmogs.length}/{ALL_LOOK_IDS.length})
          </button>
        </div>

        <div className="hb-drawer-scroll">
          {tab === 'wardrobe' ? (
            <section className="hb-wardrobe" aria-label="Cosmetic Wardrobe Transmogs">
              <div className="hb-wardrobe-top">
                <label className="hb-wardrobe-toggle">
                  <input type="checkbox" role="switch" checked={hud.showEpicLooks} onChange={(e) => onSetLooks(e.target.checked)} />
                  <span>Show transmogs on hero</span>
                </label>
                <button type="button" className="hb-mini-btn" onClick={onClearTransmog} title="Use your equipped Epic looks instead">
                  Reset All
                </button>
              </div>

              <div className="hb-wardrobe-slots" role="tablist" aria-label="Wardrobe Slots">
                {SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    role="tab"
                    aria-selected={wardrobeSlot === slot}
                    className={`hb-mini-btn ${wardrobeSlot === slot ? 'is-active-slot' : ''}`}
                    onClick={() => setWardrobeSlot(slot)}
                  >
                    {slot === 'chest' ? 'Armor / Robes' : SLOT_LABELS[slot]}
                  </button>
                ))}
              </div>

              <div className="hb-wardrobe-actions">
                <button
                  type="button"
                  className={`hb-mini-btn ${!hud.transmog[wardrobeSlot] ? 'is-active-slot' : ''}`}
                  onClick={() => onSetTransmog(wardrobeSlot, null)}
                >
                  Auto (Equipped)
                </button>
                <button
                  type="button"
                  className={`hb-mini-btn ${hud.transmog[wardrobeSlot] === 'none' ? 'is-active-slot' : ''}`}
                  onClick={() => onSetTransmog(wardrobeSlot, 'none')}
                >
                  Hide Slot
                </button>
              </div>

              <div className="hb-wardrobe-list">
                {ALL_LOOK_IDS.filter((id) => ALL_LOOKS[id].slot === wardrobeSlot).map((id) => {
                  const look = ALL_LOOKS[id];
                  const unlocked = unlockedSet.has(id);
                  const selected = hud.transmog[wardrobeSlot] === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!unlocked}
                      className={`hb-wardrobe-card ${selected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}`}
                      onClick={() => unlocked && onSetTransmog(wardrobeSlot, selected ? null : id)}
                    >
                      <span
                        className="hb-wardrobe-swatch"
                        style={{
                          background: `linear-gradient(135deg, ${hexCss(look.color)}, ${hexCss(look.accent)})`,
                        }}
                      />
                      <div className="hb-wardrobe-info">
                        <div className="hb-wardrobe-name">
                          <strong>{selected ? '✦ ' : ''}{look.name}</strong>
                          {look.tag && <em>{look.tag}</em>}
                        </div>
                        <p>{unlocked ? look.text : `🔒 ${look.unlockHint ?? 'Discover to unlock'}`}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : (
            <>
          <HelpTip topic="gear" />
          <section className="hb-paperdoll">
            {SLOTS.map((slot) => {
              const item = hud.equipped[slot];
              const rarityClass = item ? `rarity-${item.rarity} ${getLookClass(item)}` : 'rarity-empty';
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
                      style={{ color: item ? getItemLook(item).color : '#8d8476' }}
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
          {Object.values(hud.equipped).some((i) => i?.rarity === 'epic' && i.passiveId) && (
            <div className="hb-hint-switch">
              <label>
                <input type="checkbox" role="switch" checked={hud.showEpicLooks} onChange={(e) => onSetLooks(e.target.checked)} />
                <span>
                  <strong>Show worn epics</strong>
                  <em>Every Chase Epic changes how you look.</em>
                </span>
              </label>
            </div>
          )}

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

          {(sets.length > 0 || pairs.length > 0) && (
            <section className="hb-powers" aria-label="Active sets and rune pairs">
              {sets.map(({ set, worn, two, four }) => (
                <div key={set.id} className={two ? 'is-lit' : ''}>
                  <strong>
                    {set.icon} {set.name} {worn.length}/4
                  </strong>
                  <span>{four ? set.fourText : two ? `2 more for: ${set.fourText}` : 'Wear 2 pieces for its first bonus.'}</span>
                </div>
              ))}
              {pairs.map((p) => (
                <div key={p.id} className="is-lit">
                  <strong>
                    {p.icon} {p.name}
                  </strong>
                  <span>{p.text}</span>
                </div>
              ))}
            </section>
          )}

          <section className="hb-pouch" aria-label="Keys and maps">
            <span title="Opens brass chests. Named elites and finished quests give them.">🔑 {hud.chestKeys.brass} Brass</span>
            <span title="Opens royal chests. Act bosses always have one.">👑 {hud.chestKeys.royal} Royal</span>
            {hud.treasureHints.map((t) => (
              <p key={t.act}>
                🗺️ Act {t.act}: “{t.hint}” Look for the red X on your map.
              </p>
            ))}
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
                title="Salvage all unlocked non-upgrade items (keeps upgrades, set pieces, named rares & 🔒 locked items)"
              >
                Salvage ↓ {downgradeCount > 0 ? `(${downgradeCount})` : ''}
              </button>
            </div>

            {hud.bag.length === 0 ? (
              <div className="hb-bag-empty">Defeat mobs, shrines, or Mini-Bosses for Smart-Loot drops!</div>
            ) : (
              <div className="hb-bag-grid" role="list" aria-label="Backpack Loot Grid">
                {hud.bag.map((item) => {
                  const up = evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId, hud.equipped);
                  const isUp = up.verdict === 'upgrade';
                  const isLocked = lockSet.has(item.id);
                  return (
                    <div
                      key={item.id}
                      role="listitem"
                      className={`hb-bag-tile rarity-${item.rarity} ${getLookClass(item)} ${isUp ? 'is-upgrade' : ''} ${isLocked ? 'is-locked' : ''} ${hovered?.item.id === item.id ? 'is-inspected' : ''}`}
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
            </>
          )}
        </div>
      </aside>

      {/* Detached Side-Flyout Inspector: never alters drawer scrollHeight or clips at bottom! */}
      {hovered && (
        <InspectorFlyout anchorTop={hovered.anchorTop} label="Inspected Item Stats">
          <ItemTooltip
            item={hovered.item}
            classId={hud.classId}
            equipped={hud.equipped}
            equippedInSlot={hovered.source === 'bag' ? hud.equipped[hovered.item.slot] : undefined}
            actionHint={
              hovered.source === 'bag'
                ? lockSet.has(hovered.item.id)
                  ? '🔒 Locked · Left-Click Equip · Shift+Click Unlock'
                  : `Left-Click Equip · Right-Click Salvage (+${getSalvageDustValue(hovered.item)} Dust) · Shift+Click 🔒 Lock`
                : 'Currently Equipped'
            }
          />
        </InspectorFlyout>
      )}
    </>
  );
}
