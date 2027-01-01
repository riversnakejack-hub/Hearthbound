import { useState } from 'react';
import { ART_MANIFEST } from '../data/art-manifest';
import { CLASSES } from '../data/classes';
import { WORLD_TIERS } from '../sim/difficulty';
import { formatSavedAgo, getActiveSaveSlot, type SaveVault } from '../sim/saveSlots';
import type { ClassId, HeroHudSnapshot, WorldTier } from '../sim/types';
import { HintSwitch } from './HintSwitch';

interface TitleScreenProps {
  hud: HeroHudSnapshot;
  vault: SaveVault;
  onStartNewCharacter: (params: { name: string; classId: ClassId; worldTier: WorldTier }) => void;
  onLoadSlot: (slotId: string) => void;
  onRenameSlot: (slotId: string, newName: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onContinue: () => void;
  muted: boolean;
  onToggleSound: () => void;
  onSetHints: (on: boolean) => void;
}

const CLASS_CARDS: Array<{ id: ClassId; badge: string; sprite: string; role: string }> = [
  {
    id: 'hearth_warden',
    badge: '⚔️ Hybrid Spellblade',
    sprite: ART_MANIFEST.sprites.heroWarden,
    role: 'Ember Strike · Briar Nova · Starlight Lance',
  },
  {
    id: 'ember_pyromancer',
    badge: '🔥 Ranged Mage',
    sprite: ART_MANIFEST.sprites.heroPyromancer,
    role: 'Cinder Dart · Kindle Ring · Phoenix Mortar',
  },
  {
    id: 'ironbark_knight',
    badge: '🛡️ Briar Bruiser',
    sprite: ART_MANIFEST.sprites.heroKnight,
    role: 'Shield Bash · Thorn Whirlwind · Bastion Slam',
  },
];

const CLASS_ICON: Record<ClassId, string> = {
  hearth_warden: '⚔️',
  ember_pyromancer: '🔥',
  ironbark_knight: '🛡️',
};

export function TitleScreen({
  hud,
  vault,
  onStartNewCharacter,
  onLoadSlot,
  onRenameSlot,
  onDeleteSlot,
  onContinue,
  muted,
  onToggleSound,
  onSetHints,
}: TitleScreenProps) {
  const [view, setView] = useState<'saves' | 'new'>(() => (vault.slots.length > 0 ? 'saves' : 'new'));
  const [newName, setNewName] = useState('');
  const [startTier, setStartTier] = useState<WorldTier>('cozy');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeSlot = getActiveSaveSlot(vault);
  const hasProgress = Boolean(activeSlot) || hud.level > 1 || hud.bagCount > 0 || hud.hearthDust > 15;
  const activeView = vault.slots.length === 0 ? 'new' : view;

  const commitRename = (slotId: string) => {
    if (editDraft.trim()) onRenameSlot(slotId, editDraft);
    setEditingId(null);
  };

  return (
    <div className="hb-title-overlay" role="dialog" aria-modal="true" aria-label="Hearthbound Title Screen">
      <button type="button" className="hb-mute-btn hb-title-sound" onClick={onToggleSound}>
        {muted ? '🔇' : '🔊'} Sound
      </button>
      <div className="hb-title-panel">
        <div className="hb-title-crest">🔥 ACTS 1 &amp; 2 · MISTY PINEWOOD, SUNKEN LANTERN RUINS &amp; THE DEEP KETTLE</div>
        <h1 className="hb-title-logo">Hearthbound</h1>
        <p className="hb-title-sub">
          Cozy Solo-MMO Action-RPG · Named Character Saves · 3 Playable Classes · Endless Deep Kettle Delve
        </p>

        {hasProgress && (
          <button type="button" className="hb-continue-btn" onClick={onContinue}>
            Continue {activeSlot ? `“${activeSlot.name}”` : 'Expedition'} —{' '}
            <span className="hb-nowrap">
              Lv {activeSlot?.level ?? hud.level} {activeSlot ? CLASSES[activeSlot.classId].name : hud.name}
            </span>{' '}
            · <span className="hb-nowrap">{WORLD_TIERS[activeSlot?.worldTier ?? hud.worldTier].badge}</span>{' '}
            <span className="hb-nowrap">(✨ {activeSlot?.hearthDust ?? hud.hearthDust} Dust)</span>
          </button>
        )}

        {vault.slots.length > 0 && (
          <div className="hb-tab-strip hb-tab-two hb-title-tabs" role="tablist" aria-label="Title Screen Views">
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'saves'}
              className={`hb-tab-btn ${activeView === 'saves' ? 'is-active' : ''}`}
              onClick={() => setView('saves')}
            >
              📂 Saved Expeditions ({vault.slots.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'new'}
              className={`hb-tab-btn ${activeView === 'new' ? 'is-active' : ''}`}
              onClick={() => setView('new')}
            >
              ✨ New Lv 1 Character
            </button>
          </div>
        )}

        {activeView === 'saves' && vault.slots.length > 0 && (
          <section className="hb-saves-section" aria-label="Saved Characters">
            <div className="hb-saves-list">
              {vault.slots.map((slot) => {
                const isEditing = editingId === slot.id;
                const isConfirming = confirmDeleteId === slot.id;
                return (
                  <div key={slot.id} className={`hb-save-card ${slot.id === vault.activeSlotId ? 'is-active' : ''}`}>
                    <div className="hb-save-main">
                      <span className="hb-save-icon" aria-hidden="true">
                        {CLASS_ICON[slot.classId]}
                      </span>
                      <div className="hb-save-meta">
                        {isEditing ? (
                          <form
                            className="hb-save-rename-form"
                            onSubmit={(e) => {
                              e.preventDefault();
                              commitRename(slot.id);
                            }}
                          >
                            <input
                              type="text"
                              value={editDraft}
                              maxLength={36}
                              autoFocus
                              onChange={(e) => setEditDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                            />
                            <button type="submit" className="hb-mini-btn">
                              Save
                            </button>
                          </form>
                        ) : (
                          <div className="hb-save-title-row">
                            <strong>{slot.name}</strong>
                            {slot.isActMilestone && <span className="hb-save-chip is-milestone">Milestone</span>}
                            <span className="hb-save-chip">{WORLD_TIERS[slot.worldTier].badge}</span>
                          </div>
                        )}
                        <div className="hb-save-sub">
                          <span>
                            Lv {slot.level} {CLASSES[slot.classId].name}
                          </span>
                          <span>· Act {slot.activeAct}</span>
                          {slot.act1Completed && <span>· Act 1 ✓</span>}
                          {slot.act2Completed && <span>· Act 2 ✓</span>}
                          {slot.kettleBestFloor > 0 && <span>· 🪜 F{slot.kettleBestFloor}</span>}
                          <span>· ✨ {slot.hearthDust}</span>
                          <span className="hb-save-ago">· {formatSavedAgo(slot.savedAtMs)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="hb-save-actions">
                      <button
                        type="button"
                        className="hb-mini-btn is-play"
                        onClick={() => (slot.id === vault.activeSlotId ? onContinue() : onLoadSlot(slot.id))}
                      >
                        ▶ Play
                      </button>
                      <button
                        type="button"
                        className="hb-mini-btn"
                        title="Rename this save"
                        onClick={() => {
                          setEditingId(slot.id);
                          setEditDraft(slot.name);
                          setConfirmDeleteId(null);
                        }}
                      >
                        ✎
                      </button>
                      {isConfirming ? (
                        <button
                          type="button"
                          className="hb-mini-btn is-danger"
                          onClick={() => {
                            onDeleteSlot(slot.id);
                            setConfirmDeleteId(null);
                          }}
                        >
                          Confirm?
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="hb-mini-btn"
                          title="Delete this save"
                          onClick={() => setConfirmDeleteId(slot.id)}
                        >
                          🗑
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activeView === 'new' && (
          <>
            <div className="hb-title-section-label">Start a Brand-New Level 1 Character (Separate Save Slot)</div>
            <div className="hb-new-char-bar">
              <input
                type="text"
                className="hb-save-input"
                placeholder="Name your save (e.g. Adventurer Knight)..."
                maxLength={36}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                aria-label="New Save Name"
              />
              <div className="hb-tier-picker" role="group" aria-label="Starting World Tier">
                {(['cozy', 'adventurer', 'heroic'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    className={`hb-tier-pill-btn ${startTier === tier ? 'is-active' : ''}`}
                    onClick={() => setStartTier(tier)}
                    title={WORLD_TIERS[tier].description}
                  >
                    {WORLD_TIERS[tier].badge}
                  </button>
                ))}
              </div>
            </div>

            <div className="hb-title-classes">
              {CLASS_CARDS.map((card) => {
                const cls = CLASSES[card.id];
                return (
                  <button
                    key={card.id}
                    type="button"
                    className="hb-title-class-card"
                    onClick={() => onStartNewCharacter({ name: newName, classId: card.id, worldTier: startTier })}
                  >
                    <div className="hb-title-sprite-wrap">
                      <img src={card.sprite} alt={cls.name} />
                    </div>
                    <span className="hb-title-badge">{card.badge} · Starts Lv 1</span>
                    <strong>{cls.name}</strong>
                    <p>{cls.blurb}</p>
                    <span className="hb-title-kit">{card.role}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        <HintSwitch on={hud.hintsOn} onChange={onSetHints} />

        <div className="hb-title-controls">
          <span>WASD / Right-Click Move</span>
          <span>Tab Target</span>
          <span>1–6 Spells &amp; Ultimate</span>
          <span>Space Hop</span>
          <span>Esc Save / Load · C Gear · N Talents · B Camp</span>
        </div>
      </div>
    </div>
  );
}
