import { useState } from 'react';
import { DYE_CHANNELS, DYES } from '../data/dyes';
import { SLOT_ICONS, SLOT_LABELS } from '../data/items';
import {
  canForgeItem,
  getForgeCost,
  HEARTH_RUNE_MAP,
  HEARTH_RUNES,
  isSocketableSlot,
  MAX_FORGE_RANK,
} from '../sim/forging';
import { canReforgeItem, getReforgeCost } from '../sim/reforge';
import type { DyeChannel, DyeId, GearSlot, HeroHudSnapshot, RuneId, StatKey } from '../sim/types';
import { HelpTip } from './HelpTip';
import { RUNE_PAIRS, RUNE_SONGS } from '../data/relics';
import { getItemLook, getRunePairs, getRuneSong } from '../sim/relics';
import { ItemTooltip } from './ItemTooltip';
import { QUEST_GIVERS } from '../data/storyQuests';
import { StoryQuestCard, type StoryQuestActions } from './StoryQuestCard';

interface OrinForgePanelProps extends StoryQuestActions {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onForgeSlot: (slot: GearSlot) => void;
  onSocketRune: (slot: GearSlot, runeId: RuneId) => void;
  onRollReforge: (slot: GearSlot, statKey: StatKey) => void;
  onResolveReforge: (keepNew: boolean) => void;
  onApplyDye: (channel: DyeChannel, dyeId: DyeId | null) => void;
  onApplyDyeAll: (dyeId: DyeId | null) => void;
}

const STAT_LABELS: Record<StatKey, string> = {
  power: 'Power',
  vitality: 'Vitality',
  critChance: 'Crit Chance',
  haste: 'Haste',
  moveSpeed: 'Move Speed',
  magicFind: 'Magic Find',
};

function fmtStat(key: StatKey, val: number): string {
  if (key === 'power' || key === 'vitality') return `+${Math.round(val)} ${STAT_LABELS[key]}`;
  return `+${Math.round(val * 100)}% ${STAT_LABELS[key]}`;
}

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];

export function OrinForgePanel({
  hud,
  onClose,
  onForgeSlot,
  onSocketRune,
  onRollReforge,
  onResolveReforge,
  onApplyDye,
  onApplyDyeAll,
  ...questActions
}: OrinForgePanelProps) {
  const [tab, setTab] = useState<'forge' | 'dyes'>('forge');
  const [dyeChannel, setDyeChannel] = useState<DyeChannel>('cloak');
  const [selectedSlot, setSelectedSlot] = useState<GearSlot>('weapon');
  const selectedItem = hud.equipped[selectedSlot];
  const rank = selectedItem?.forgeRank ?? 0;
  const cost = getForgeCost(rank);
  const canForge = canForgeItem(selectedItem, hud.hearthDust, hud.sunkenBrass);

  const activePairs = new Set(getRunePairs(new Set(Object.values(hud.equipped).flatMap((i) => (i?.runeId ? [i.runeId] : [])))).map((p) => p.id));
  const unlockedDyes = new Set(hud.dyes.unlocked);
  const song = getRuneSong(hud.equipped);

  return (
    <aside className="hb-drawer hb-drawer-right hb-orin-drawer" aria-label="Tinker-Smith Orin Forge">
      <div className="hb-drawer-head">
        <div>
          <h2>⚒️ Tinker-Smith Orin</h2>
          <p className="hb-drawer-sub">
            Hearth-Forging &amp; Runes · <strong>✨ {hud.hearthDust} Dust</strong> ·{' '}
            <strong>⚙️ {hud.sunkenBrass} Sunken Brass</strong>
          </p>
        </div>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Orin Forge">
          ✕
        </button>
      </div>

      <blockquote className="hb-rowan-quote">
        “Bring me Sunken Brass from the ruins and I’ll temper your gear to +5—100% guaranteed, never breaks, with a 15% Masterwork Crit for an extra bonus stat!”
      </blockquote>

      {QUEST_GIVERS[hud.actNumber].id === 'orin' && <StoryQuestCard hud={hud} {...questActions} />}

      <div className="hb-tab-strip hb-tab-two" role="tablist" aria-label="Orin Forge Sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'forge'}
          className={`hb-tab-btn ${tab === 'forge' ? 'is-active' : ''}`}
          onClick={() => setTab('forge')}
        >
          ⚒️ Forge &amp; Runes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'dyes'}
          className={`hb-tab-btn ${tab === 'dyes' ? 'is-active' : ''}`}
          onClick={() => setTab('dyes')}
        >
          🎨 Dye Vat ({hud.dyes.unlocked.length}/{DYES.length})
        </button>
      </div>

      {tab === 'dyes' ? (
        <section className="hb-dye-vat" aria-label="Orin Dye Vat">
          <p className="hb-rowan-hint">
            Recolor your outfit, weapon glow, and worn Epic Looks freely! Open Wooden, Brass, Treasure &amp; Royal Chests to discover all {DYES.length} dyes.
          </p>

          <div className="hb-dye-channels" role="tablist" aria-label="Dye Channels">
            {DYE_CHANNELS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={dyeChannel === ch.id}
                className={`hb-mini-btn ${dyeChannel === ch.id ? 'is-play' : ''}`}
                onClick={() => setDyeChannel(ch.id)}
                title={ch.desc}
              >
                {ch.icon} {ch.label}
              </button>
            ))}
          </div>

          <div className="hb-dye-actions-row">
            <button
              type="button"
              className="hb-mini-btn"
              onClick={() => onApplyDye(dyeChannel, null)}
            >
              Clear {DYE_CHANNELS.find((c) => c.id === dyeChannel)?.label}
            </button>
            <button
              type="button"
              className="hb-mini-btn"
              disabled={!hud.dyes.applied[dyeChannel]}
              onClick={() => hud.dyes.applied[dyeChannel] && onApplyDyeAll(hud.dyes.applied[dyeChannel]!)}
            >
              ✨ Match All Slots
            </button>
            <button type="button" className="hb-mini-btn" onClick={() => onApplyDyeAll(null)}>
              ↺ Reset All
            </button>
          </div>

          <div className="hb-dye-grid">
            {DYES.map((dye) => {
              const owned = unlockedDyes.has(dye.id);
              const selected = hud.dyes.applied[dyeChannel] === dye.id;
              return (
                <button
                  key={dye.id}
                  type="button"
                  disabled={!owned}
                  className={`hb-dye-swatch-card ${selected ? 'is-selected' : ''} ${owned ? '' : 'is-locked'}`}
                  onClick={() => owned && onApplyDye(dyeChannel, selected ? null : dye.id)}
                  title={owned ? `Apply ${dye.name}` : dye.sourceHint}
                >
                  <span
                    className="hb-dye-orb"
                    style={{ background: `linear-gradient(135deg, ${dye.cssHex}, ${dye.accentCss})` }}
                  />
                  <div className="hb-dye-meta">
                    <strong>
                      {selected ? '✓ ' : ''}
                      {dye.name}
                    </strong>
                    <span>{owned ? 'Ready' : `🔒 ${dye.source === 'chest' ? 'Any Chest' : 'Brass / Royal Chest'}`}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <>
      <HelpTip topic="forge" />
      <HelpTip topic="runes" />

      <div className="hb-orin-slots" role="tablist" aria-label="Select Equipped Slot to Forge">
        {SLOTS.map((slot) => {
          const item = hud.equipped[slot];
          const r = item?.forgeRank ?? 0;
          return (
            <button
              key={slot}
              type="button"
              role="tab"
              aria-selected={selectedSlot === slot}
              className={`hb-orin-slot-btn ${selectedSlot === slot ? 'is-active' : ''}`}
              onClick={() => setSelectedSlot(slot)}
            >
              <img src={item?.icon ?? SLOT_ICONS[slot]} alt={SLOT_LABELS[slot]} />
              <span>{SLOT_LABELS[slot]}</span>
              {r > 0 && <strong className="hb-forge-pip">+{r}</strong>}
            </button>
          );
        })}
      </div>

      {selectedItem ? (
        <>
          <ItemTooltip item={selectedItem} classId={hud.classId} equipped={hud.equipped} />

          <section className="hb-rowan-section">
            <div className="hb-orin-forge-row">
              <div>
                <h3>Hearth-Forging ({rank} / {MAX_FORGE_RANK})</h3>
                <p className="hb-rowan-hint">
                  {rank >= MAX_FORGE_RANK
                    ? '★ Fully Tempered (+40% base stats)!'
                    : `Next: +${rank + 1} (+8% stats, 15% Masterwork Crit) · ✨ ${cost.dust} Dust + ⚙️ ${cost.brass} Brass`}
                </p>
              </div>
              <button
                type="button"
                className="hb-nav-btn hb-forge-cta"
                disabled={!canForge}
                onClick={() => onForgeSlot(selectedSlot)}
              >
                {rank >= MAX_FORGE_RANK ? '★ MAX' : `⚒️ Forge +${rank + 1}`}
              </button>
            </div>
          </section>

          {canReforgeItem(selectedItem) && (() => {
            const reforgeCost = getReforgeCost(selectedItem, selectedItem.reforgeCount ?? 0);
            const canAfford = hud.hearthDust >= reforgeCost.dust && hud.sunkenBrass >= reforgeCost.brass;
            const pending =
              hud.pendingReforge &&
              hud.pendingReforge.slot === selectedSlot &&
              hud.pendingReforge.itemId === selectedItem.id
                ? hud.pendingReforge
                : null;
            const statKeys = (Object.keys(selectedItem.stats) as StatKey[]).filter(
              (k) => typeof selectedItem.stats[k] === 'number' && (selectedItem.stats[k] ?? 0) > 0,
            );
            return (
              <section className="hb-rowan-section" aria-label="Mystic Stat Reforge">
                <h3>🎲 Mystic Stat Reforge</h3>
                <p className="hb-rowan-hint">
                  Pick any stat on a Rare or Epic to re-roll (✨ {reforgeCost.dust} Dust + ⚙️ {reforgeCost.brass} Brass). Choose Keep Old or Take New—never bricks your gear!
                </p>
                {pending ? (
                  <div className="hb-reforge-compare">
                    <div className="hb-reforge-choice">
                      <span>Old Stat</span>
                      <strong>{fmtStat(pending.statKey, pending.oldValue)}</strong>
                      <button type="button" className="hb-mini-btn" onClick={() => onResolveReforge(false)}>
                        Keep Old
                      </button>
                    </div>
                    <div className="hb-reforge-choice is-new">
                      <span>New Roll</span>
                      <strong>{fmtStat(pending.newKey, pending.newValue)}</strong>
                      <button type="button" className="hb-mini-btn is-play" onClick={() => onResolveReforge(true)}>
                        ✦ Take New
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="hb-reforge-stat-list">
                    {statKeys.map((k) => (
                      <button
                        key={k}
                        type="button"
                        className="hb-mini-btn"
                        disabled={!canAfford}
                        onClick={() => onRollReforge(selectedSlot, k)}
                      >
                        🎲 Reforge {fmtStat(k, selectedItem.stats[k] ?? 0)}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            );
          })()}

          <section className="hb-rowan-section">
            <h3>
              🔮 Hearth Rune Socket{' '}
              {!isSocketableSlot(selectedSlot) && <span className="hb-rowan-hint">(Weapon, Chest &amp; Trinket only)</span>}
            </h3>
            {isSocketableSlot(selectedSlot) && (
              <div className="hb-rune-grid">
                {HEARTH_RUNES.map((rune) => {
                  const owned = hud.runesOwned[rune.id] ?? 0;
                  const equippedHere = selectedItem.runeId === rune.id;
                  return (
                    <button
                      key={rune.id}
                      type="button"
                      className={`hb-rune-card ${equippedHere ? 'is-equipped' : ''}`}
                      disabled={!equippedHere && owned <= 0}
                      onClick={() => !equippedHere && owned > 0 && onSocketRune(selectedSlot, rune.id)}
                      title={rune.summary}
                    >
                      <div className="hb-rune-head">
                        <strong style={{ color: rune.color }}>
                          {rune.icon} {rune.name}
                        </strong>
                        <span>{equippedHere ? 'Socketed' : `×${owned}`}</span>
                      </div>
                      <p>{rune.summary}</p>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="hb-pair-list">
              <strong>Rune pairs: wear both runes, in any two pieces</strong>
              {RUNE_PAIRS.map((p) => (
                <div key={p.id} className={activePairs.has(p.id) ? 'is-lit' : ''}>
                  <span>
                    {p.runes.map((r) => HEARTH_RUNE_MAP[r].name.replace(/ Rune$/, '')).join(' + ')}
                  </span>
                  <em>{p.text}</em>
                </div>
              ))}
            </div>
            <div className="hb-pair-list">
              <strong>Rune songs: three runes in the right order, weapon, chest, trinket</strong>
              {RUNE_SONGS.map((s) => {
                const isHeard = hud.powerBook.songs.includes(s.id);
                return (
                  <div key={s.id} className={song?.id === s.id ? 'is-lit' : ''}>
                    <span>{isHeard ? `${s.icon} ${s.name}: ${s.runes.map((id) => HEARTH_RUNE_MAP[id].name.replace(/ Rune$/, '')).join(', ')}` : '🎵 A song nobody has heard'}</span>
                    <em>{isHeard ? s.text : s.riddle}</em>
                  </div>
                );
              })}
            </div>
            {selectedItem.runeId && HEARTH_RUNE_MAP[selectedItem.runeId] && (
              <div className="hb-rowan-hint">
                Active Rune: <strong>{HEARTH_RUNE_MAP[selectedItem.runeId].name}</strong> — swapping returns the previous Rune to your pouch.
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="hb-bag-empty">
          No {SLOT_LABELS[selectedSlot]} equipped yet — equip an item in Gear (C) to forge it!
        </div>
      )}

      {selectedItem && (
        <div className="hb-rowan-hint">
          Currently inspecting{' '}
          <strong style={{ color: getItemLook(selectedItem).color }}>{selectedItem.name}</strong>
        </div>
      )}
        </>
      )}
    </aside>
  );
}
