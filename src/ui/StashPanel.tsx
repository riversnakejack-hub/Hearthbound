import { getItemIcon } from '../data/gearPictures';
import { useEffect, useState } from 'react';
import { SLOT_LABELS } from '../data/items';
import { getLookClass } from '../sim/relics';
import { evaluateItemUpgrade } from '../sim/stats';
import type { GearItem, GearSlot, HeroHudSnapshot } from '../sim/types';
import { InspectorFlyout } from './InspectorFlyout';
import { ItemTooltip } from './ItemTooltip';

interface StashPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onDeposit: (itemId: string) => void;
  onWithdraw: (itemId: string) => void;
  onToggleLock: (itemId: string) => void;
  onSortStash: () => void;
}

interface HoveredStashItem {
  item: GearItem;
  zone: 'stash' | 'bag';
  anchorTop: number;
}

const FILTER_TABS: ReadonlyArray<{ id: 'all' | GearSlot; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'weapon', label: 'Weapons' },
  { id: 'helm', label: 'Helms' },
  { id: 'chest', label: 'Chest' },
  { id: 'boots', label: 'Boots' },
  { id: 'trinket', label: 'Trinkets' },
];

export function StashPanel({
  hud,
  onClose,
  onDeposit,
  onWithdraw,
  onToggleLock,
  onSortStash,
}: StashPanelProps) {
  const [slotFilter, setSlotFilter] = useState<'all' | GearSlot>('all');
  const [hovered, setHovered] = useState<HoveredStashItem | null>(null);
  const lockSet = new Set(hud.lockedItemIds);

  const visibleStash =
    slotFilter === 'all' ? hud.stash : hud.stash.filter((i) => i.slot === slotFilter);

  useEffect(() => {
    if (!hovered) return;
    const exists =
      hovered.zone === 'stash'
        ? hud.stash.some((i) => i.id === hovered.item.id)
        : hud.bag.some((i) => i.id === hovered.item.id);
    if (!exists) setHovered(null);
  }, [hovered, hud.stash, hud.bag]);

  const inspect = (item: GearItem, zone: 'stash' | 'bag', el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const maxTop = Math.max(132, window.innerHeight - 365);
    const clampedTop = Math.max(132, Math.min(rect.top - 12, maxTop));
    setHovered({ item, zone, anchorTop: clampedTop });
  };

  return (
    <>
      <aside className="hb-drawer hb-drawer-left hb-char-drawer hb-stash-drawer" aria-label="Campfire Vault Stash">
        <div className="hb-drawer-head">
          <div>
            <h2>📦 Campfire Vault</h2>
            <p className="hb-drawer-sub">
              Town Stash ({hud.stash.length}/{hud.stashMax}) · Shared across all 3 Classes
            </p>
          </div>
          <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Campfire Vault">
            ✕
          </button>
        </div>

        <div className="hb-stash-toolbar">
          <div className="hb-stash-filters" role="tablist" aria-label="Filter Stash by Slot">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={slotFilter === tab.id}
                className={`hb-stash-tab ${slotFilter === tab.id ? 'is-active' : ''}`}
                onClick={() => setSlotFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="hb-mini-btn"
            disabled={hud.stash.length < 2}
            onClick={onSortStash}
            title="Sort Vault by Slot, Rarity, and Class DPS Score"
          >
            ⇅ Sort
          </button>
        </div>

        <div className="hb-drawer-scroll">
          <section className="hb-bag-section">
            <div className="hb-bag-head">
              <span>
                Stored Gear ({visibleStash.length}
                {slotFilter !== 'all' ? ` ${SLOT_LABELS[slotFilter]}` : ''})
              </span>
              <span className="hb-stash-hint">Click to Withdraw · Shift+Click 🔒</span>
            </div>

            {visibleStash.length === 0 ? (
              <div className="hb-bag-empty">
                {hud.stash.length === 0
                  ? 'Your 48-slot Campfire Vault is empty. Click any Backpack item below to stash it safely!'
                  : `No ${SLOT_LABELS[slotFilter as GearSlot]} items stored in the Vault yet.`}
              </div>
            ) : (
              <div className="hb-bag-grid" role="list" aria-label="Campfire Vault Grid">
                {visibleStash.map((item) => {
                  const up = evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId, hud.equipped);
                  const isUp = up.verdict === 'upgrade';
                  const isLocked = lockSet.has(item.id);
                  return (
                    <div
                      key={item.id}
                      role="listitem"
                      className={`hb-bag-tile rarity-${item.rarity} ${getLookClass(item)} ${isUp ? 'is-upgrade' : ''} ${hovered?.item.id === item.id ? 'is-inspected' : ''}`}
                      onMouseEnter={(e) => inspect(item, 'stash', e.currentTarget)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={(e) => {
                        if (e.shiftKey) onToggleLock(item.id);
                        else onWithdraw(item.id);
                      }}
                      tabIndex={0}
                      aria-label={`Stored ${item.name} Item Lv ${item.itemLevel}`}
                    >
                      <img src={getItemIcon(item)} alt={item.name} />
                      {isUp && (
                        <span className="hb-bag-up-badge">
                          {up.isEmptySlot ? '▲' : `▲+${up.percentDelta}%`}
                        </span>
                      )}
                      {isLocked && <span className="hb-bag-lock-pip" title="Locked">🔒</span>}
                      <span className="hb-bag-ilvl">{item.itemLevel}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="hb-bag-section hb-stash-deposit-section">
            <div className="hb-bag-head">
              <span>
                Quick-Deposit from Backpack ({hud.bagCount}/{hud.bagMax})
              </span>
              <span className="hb-stash-hint">Click to Store in Vault</span>
            </div>

            {hud.bag.length === 0 ? (
              <div className="hb-bag-empty">Backpack is empty.</div>
            ) : (
              <div className="hb-bag-grid" role="list" aria-label="Backpack Deposit Grid">
                {hud.bag.map((item) => {
                  const up = evaluateItemUpgrade(item, hud.equipped[item.slot], hud.classId, hud.equipped);
                  const isUp = up.verdict === 'upgrade';
                  const isLocked = lockSet.has(item.id);
                  return (
                    <div
                      key={item.id}
                      role="listitem"
                      className={`hb-bag-tile rarity-${item.rarity} ${getLookClass(item)} ${isUp ? 'is-upgrade' : ''} ${hovered?.item.id === item.id ? 'is-inspected' : ''}`}
                      onMouseEnter={(e) => inspect(item, 'bag', e.currentTarget)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={(e) => {
                        if (e.shiftKey) onToggleLock(item.id);
                        else onDeposit(item.id);
                      }}
                      tabIndex={0}
                      aria-label={`Deposit ${item.name} Item Lv ${item.itemLevel}`}
                    >
                      <img src={getItemIcon(item)} alt={item.name} />
                      {isUp && (
                        <span className="hb-bag-up-badge">
                          {up.isEmptySlot ? '▲' : `▲+${up.percentDelta}%`}
                        </span>
                      )}
                      {isLocked && <span className="hb-bag-lock-pip" title="Locked">🔒</span>}
                      <span className="hb-bag-ilvl">{item.itemLevel}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </aside>

      {hovered && (
        <InspectorFlyout anchorTop={hovered.anchorTop} label="Inspected Vault Item">
          <ItemTooltip
            item={hovered.item}
            classId={hud.classId}
            equipped={hud.equipped}
            equippedInSlot={hud.equipped[hovered.item.slot]}
            actionHint={
              hovered.zone === 'stash'
                ? 'Left-Click to Withdraw to Backpack · Shift+Click to Lock/Unlock'
                : 'Left-Click to Deposit in Campfire Vault · Shift+Click to Lock/Unlock'
            }
          />
        </InspectorFlyout>
      )}
    </>
  );
}
