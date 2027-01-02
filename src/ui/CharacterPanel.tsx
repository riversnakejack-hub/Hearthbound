import { getItemIcon } from '../data/gearPictures';
import { useEffect, useRef, useState } from 'react';
import { ALL_LOOKS, ALL_LOOK_IDS } from '../data/epicLooks';
import { SLOT_ICONS, SLOT_LABELS } from '../data/items';
import { ENCHANT_DUST_COST, getSalvageDustValue } from '../sim/loot';
import { evaluateItemUpgrade, HP_PER_VITALITY } from '../sim/stats';
import { getItemLook, getLookClass, getRunePairs, getSetProgress, isCollectible } from '../sim/relics';
import { isJunk, MAX_BUILD_LOADOUTS } from '../sim/loadouts';
import { orderBag, type BagOrder } from '../sim/inventory';
import type { BagDeed, ChasePassiveId, GearItem, GearSlot, HeroHudSnapshot, LookId, LootFilterMode, MobKind, StatKey } from '../sim/types';
import { HelpTip } from './HelpTip';
import { InspectorFlyout } from './InspectorFlyout';
import { ItemTooltip } from './ItemTooltip';
import { MARKS_FULL } from '../data/powerBook';
import { PowerBookPage } from './PowerBookPage';

const STAT_ROWS: ReadonlyArray<{ key: StatKey; label: string; text: string; show: (s: HeroHudSnapshot['stats']) => string; isGold?: boolean }> = [
  { key: 'power', label: 'Power', text: 'Every hit and every heal grows with it.', show: (s) => `${s.power}` },
  { key: 'vitality', label: 'Vitality', text: `Each point is ${HP_PER_VITALITY} more health.`, show: (s) => `${s.vitality}` },
  { key: 'critChance', label: 'Crit', text: 'How often a hit or heal lands much harder.', show: (s) => `${s.critPct}%` },
  { key: 'haste', label: 'Haste', text: 'Your spells come back sooner.', show: (s) => `${s.hastePct}%` },
  { key: 'moveSpeed', label: 'Speed', text: 'How much faster you walk.', show: (s) => `+${s.moveSpeedPct}%` },
  { key: 'magicFind', label: 'Magic Find', text: 'Rare and epic gear drops more often.', show: (s) => `+${s.magicFindPct}%`, isGold: true },
];

interface CharacterPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onEquipFromBag: (itemId: string) => void;
  onSalvageItem: (itemId: string) => void;
  onHandleMany: (what: BagDeed, itemIds: readonly string[]) => void;
  onSalvageJunk: () => void;
  onSalvageDowngrades: () => void;
  onToggleLock: (itemId: string) => void;
  onOpenStash: () => void;
  onEnchantSlot: (slot: GearSlot) => void;
  onSetLooks: (on: boolean) => void;
  onSetTransmog: (slot: GearSlot, lookId: LookId | 'none' | null) => void;
  onClearTransmog: () => void;
  onSetLootFilter: (mode: LootFilterMode) => void;
  onWearPower: (id: ChasePassiveId | null) => void;
  onClaimEpic: (boss: MobKind, key: string) => void;
  onSaveLoadout: (slotIndex: number, name: string) => void;
  onApplyLoadout: (loadoutId: string) => void;
  onDeleteLoadout: (loadoutId: string) => void;
}

interface HoveredItemState {
  item: GearItem;
  source: 'equipped' | 'bag';
  anchorTop: number;
}

/** Stays as chosen until the game is closed. */
let lastOrder: BagOrder = 'found';

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];

export function CharacterPanel({
  hud,
  onClose,
  onEquipFromBag,
  onSalvageItem,
  onHandleMany,
  onSalvageJunk,
  onSalvageDowngrades,
  onToggleLock,
  onOpenStash,
  onEnchantSlot,
  onSetLooks,
  onSetTransmog,
  onClearTransmog,
  onSetLootFilter,
  onWearPower,
  onClaimEpic,
  onSaveLoadout,
  onApplyLoadout,
  onDeleteLoadout,
}: CharacterPanelProps) {
  const [tab, setTab] = useState<'gear' | 'epics' | 'wardrobe' | 'loadouts'>('gear');
  const [loadoutName, setLoadoutName] = useState('');
  const [wardrobeSlot, setWardrobeSlot] = useState<GearSlot>('chest');
  const [hovered, setHovered] = useState<HoveredItemState | null>(null);
  const [order, setOrder] = useState<BagOrder>(lastOrder);
  /** Null while no pieces are being marked. */
  const [marked, setMarked] = useState<ReadonlySet<string> | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const lockSet = new Set(hud.lockedItemIds);
  const unlockedSet = new Set(hud.unlockedTransmogs);
  const hexCss = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

  const junkCount = hud.bag.filter((i) => isJunk(i, hud.equipped, hud.classId, hud.lockedItemIds)).length;
  const upgradeCount = hud.bag.filter(
    (item) => evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId, hud.equipped).verdict === 'upgrade',
  ).length;
  const downgradeCount = hud.bag.filter(
    (item) => !lockSet.has(item.id) && !isCollectible(item) && evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId, hud.equipped).verdict !== 'upgrade',
  ).length;

  const gainOf = (item: GearItem) => evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId, hud.equipped).percentDelta;
  const shownBag = orderBag(hud.bag, order, gainOf);
  const markedItems = hud.bag.filter((i) => marked?.has(i.id));
  const markedLoose = markedItems.filter((i) => !lockSet.has(i.id));
  const toggleMark = (id: string) => {
    const next = new Set(marked);
    if (!next.delete(id)) next.add(id);
    setMarked(next);
  };
  const handleMarked = (what: BagDeed) => {
    onHandleMany(what, markedItems.map((i) => i.id));
    if (what !== 'lock') setMarked(new Set());
  };

  const hasFullBar = Object.values(hud.powerBook.marks).some((n) => n >= MARKS_FULL);
  /** One piece alone does nothing yet, and its own card says what it belongs to. */
  const sets = getSetProgress(hud.equipped).filter((s) => s.two);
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

        <div className="hb-tab-strip" role="tablist">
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
            aria-selected={tab === 'epics'}
            className={`hb-tab-btn ${tab === 'epics' ? 'is-active' : ''}`}
            onClick={() => {
              setTab('epics');
              setHovered(null);
            }}
          >
            📖 Epics{hasFullBar ? ' 🏅' : ''}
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
            ✨ Wardrobe
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'loadouts'}
            className={`hb-tab-btn ${tab === 'loadouts' ? 'is-active' : ''}`}
            onClick={() => {
              setTab('loadouts');
              setHovered(null);
            }}
          >
            ⚡ Loadouts
          </button>
        </div>

        <div className="hb-drawer-scroll">
          {tab === 'epics' ? (
            <PowerBookPage hud={hud} onWear={onWearPower} onClaim={onClaimEpic} />
          ) : tab === 'loadouts' ? (
            <section className="hb-loadouts-pane" aria-label="Saved Build Loadouts">
              <p className="hb-camp-note">
                Save up to {MAX_BUILD_LOADOUTS} builds for <strong>{hud.name}</strong> (Gear from Equipped/Bag, Talents, Spell Morphs &amp; Wardrobe).
              </p>
              <div className="hb-loadout-input-row">
                <input
                  type="text"
                  className="hb-name-input"
                  value={loadoutName}
                  maxLength={26}
                  placeholder="Optional preset name (e.g. Boss Spec)"
                  aria-label="Build Loadout Name"
                  onChange={(e) => setLoadoutName(e.target.value)}
                />
              </div>
              <div className="hb-loadouts-list">
                {Array.from({ length: MAX_BUILD_LOADOUTS }, (_, idx) => {
                  const presetId = `${hud.classId}-preset-${idx + 1}`;
                  const existing = hud.loadouts.find((l) => l.id === presetId);
                  const talentPts = existing
                    ? Object.values(existing.talents).reduce((sum, n) => sum + (n ?? 0), 0)
                    : 0;
                  const gearCount = existing ? Object.keys(existing.equippedIds).length : 0;
                  return (
                    <div key={presetId} className={`hb-loadout-card ${existing ? 'is-filled' : ''}`}>
                      <div className="hb-loadout-meta">
                        <strong>{existing ? `⚡ ${existing.name}` : `Slot ${idx + 1} · Empty`}</strong>
                        <span>
                          {existing
                            ? `${gearCount} gear · ${talentPts} talent pts · ${Object.keys(existing.spellMorphs).length} morphs`
                            : 'Click Save Current to store your active gear, talents & morphs'}
                        </span>
                      </div>
                      <div className="hb-loadout-btns">
                        <button
                          type="button"
                          className="hb-mini-btn"
                          onClick={() => {
                            onSaveLoadout(idx, loadoutName.trim() || existing?.name || `Preset ${idx + 1}`);
                            setLoadoutName('');
                          }}
                        >
                          {existing ? 'Overwrite' : 'Save Current'}
                        </button>
                        {existing && (
                          <>
                            <button
                              type="button"
                              className="hb-mini-btn hb-claim-btn"
                              onClick={() => onApplyLoadout(existing.id)}
                            >
                              Equip
                            </button>
                            <button
                              type="button"
                              className="hb-mini-btn"
                              onClick={() => onDeleteLoadout(existing.id)}
                              title="Delete preset"
                              aria-label={`Delete ${existing.name}`}
                            >
                              🗑
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : tab === 'wardrobe' ? (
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
                  className={`hb-gear-row ${rarityClass} ${item && hovered?.item.id === item.id ? 'is-inspected' : ''}`}
                  onMouseEnter={(e) => item && inspectItem(item, 'equipped', e.currentTarget)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div className={`hb-gear-icon-box ${rarityClass}`}>
                    <img src={item ? getItemIcon(item) : SLOT_ICONS[slot]} alt={SLOT_LABELS[slot]} />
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

          <section className="hb-stat-grid">
            {STAT_ROWS.map(({ key, label, text, show, isGold }) => {
              const isFull = hud.stats.full.includes(key);
              return (
                <div key={key} title={isFull ? `${text} This is as high as it goes: more of it on gear does nothing.` : text}>
                  <span>{label}</span>
                  <strong className={isGold ? 'hb-gold-val' : ''}>
                    {show(hud.stats)}
                    {isFull && <em className="hb-stat-full">most</em>}
                  </strong>
                </div>
              );
            })}
          </section>

          {(sets.length > 0 || pairs.length > 0) && (
            <section className="hb-powers" aria-label="Active sets and rune pairs">
              {sets.map(({ set, worn, four }) => (
                <div key={set.id} className="is-lit">
                  <strong>
                    {set.icon} {set.name} {worn.length}/4
                  </strong>
                  <span>{four ? set.fourText : `2 more for: ${set.fourText}`}</span>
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
                title="Salvage plain Common & Uncommon pieces (keeps whatever is better than what you wear)"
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
              <label className="hb-filter-select" title="Automatically salvage non-upgrade lower-rarity drops into Hearth Dust on pickup (never dusts upgrades, empty-slot items, sets, named rares, or epics)">
                <span>Auto-Dust:</span>
                <select
                  aria-label="Cozy Loot Filter"
                  value={hud.lootFilter}
                  onChange={(e) => onSetLootFilter(e.target.value as LootFilterMode)}
                >
                  <option value="off">Off</option>
                  <option value="common">Common</option>
                  <option value="uncommon">Up to uncommon</option>
                  <option value="rare">Up to plain rare</option>
                </select>
              </label>
              <label className="hb-filter-select">
                <span>Order:</span>
                <select
                  aria-label="Order of the backpack"
                  value={order}
                  onChange={(e) => {
                    lastOrder = e.target.value as BagOrder;
                    setOrder(lastOrder);
                  }}
                >
                  <option value="found">As found</option>
                  <option value="best">Best first</option>
                  <option value="slot">By slot</option>
                  <option value="rarity">By rarity</option>
                </select>
              </label>
              <button type="button" className={`hb-mini-btn ${marked ? 'hb-claim-btn' : ''}`} aria-pressed={marked !== null} disabled={hud.bag.length === 0 && !marked} onClick={() => setMarked(marked ? null : new Set())}>
                {marked ? '✓ Done' : 'Mark several'}
              </button>
            </div>

            {marked && (
              <div className="hb-bag-actions hb-bag-marked" role="group" aria-label="Marked pieces">
                <span>{markedItems.length === 0 ? 'Click the pieces you mean.' : `${markedItems.length} marked:`}</span>
                {markedItems.length > 0 && (
                  <>
                    <button type="button" className="hb-mini-btn hb-salvage-down-btn" disabled={markedLoose.length === 0} onClick={() => handleMarked('salvage')}>
                      Salvage (+{markedLoose.reduce((sum, i) => sum + getSalvageDustValue(i), 0)} Dust)
                    </button>
                    <button type="button" className="hb-mini-btn" onClick={() => handleMarked('vault')}>
                      📦 To the vault
                    </button>
                    <button type="button" className="hb-mini-btn" onClick={() => handleMarked('lock')}>
                      {markedLoose.length === 0 ? '🔓 Unlock' : '🔒 Lock'}
                    </button>
                  </>
                )}
              </div>
            )}

            {hud.bag.length === 0 ? (
              <div className="hb-bag-empty">Nothing here yet. Beat foes and open chests: what drops fits your class.</div>
            ) : (
              <div className="hb-bag-grid" role="list" aria-label="Backpack Loot Grid">
                {shownBag.map((item) => {
                  const up = evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId, hud.equipped);
                  const isUp = up.verdict === 'upgrade';
                  const isLocked = lockSet.has(item.id);
                  return (
                    <div
                      key={item.id}
                      role="listitem"
                      className={`hb-bag-tile rarity-${item.rarity} ${getLookClass(item)} ${isUp ? 'is-upgrade' : ''} ${isLocked ? 'is-locked' : ''} ${marked?.has(item.id) ? 'is-marked' : ''} ${hovered?.item.id === item.id ? 'is-inspected' : ''}`}
                      onMouseEnter={(e) => inspectItem(item, 'bag', e.currentTarget)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={(e) => inspectItem(item, 'bag', e.currentTarget)}
                      onBlur={() => setHovered(null)}
                      onClick={(e) => {
                        if (marked) toggleMark(item.id);
                        else if (e.shiftKey) onToggleLock(item.id);
                        else onEquipFromBag(item.id);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (marked) toggleMark(item.id);
                        else onSalvageItem(item.id);
                      }}
                      tabIndex={0}
                      aria-label={`${item.name} Item Lv ${item.itemLevel}${isLocked ? ' locked' : ''}${isUp ? ` +${up.percentDelta}% upgrade` : ''}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (marked) toggleMark(item.id);
                          else onEquipFromBag(item.id);
                        }
                      }}
                    >
                      <img src={getItemIcon(item)} alt={item.name} />
                      {isUp && (
                        <span className="hb-bag-up-badge">
                          {up.isEmptySlot ? '▲' : `▲+${up.percentDelta}%`}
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

          <section className="hb-pouch" aria-label="Keys and maps">
            <span title="Opens brass chests. Named elites and finished quests give them.">🔑 {hud.chestKeys.brass} Brass</span>
            <span title="Opens royal chests. Act bosses always have one.">👑 {hud.chestKeys.royal} Royal</span>
            {hud.treasureHints.map((t) => (
              <p key={t.act}>
                🗺️ Act {t.act}: “{t.hint}” Look for the red X on your map.
              </p>
            ))}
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
              hovered.source === 'bag' && marked
                ? 'Click to mark it'
                : hovered.source === 'bag'
                ? lockSet.has(hovered.item.id)
                  ? '🔒 Locked · Left-Click Equip · Shift+Click Unlock'
                  : `Left-Click Equip · Right-Click Salvage (+${getSalvageDustValue(hovered.item)} Dust${hovered.item.rarity === 'epic' && hovered.item.passiveId && !hud.powerBook.known.includes(hovered.item.passiveId) ? ', and keep its power for good' : ''}) · Shift+Click 🔒 Lock`
                : 'Currently Equipped'
            }
          />
        </InspectorFlyout>
      )}
    </>
  );
}
