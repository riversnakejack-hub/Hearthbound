import { ACTS } from '../data/acts';
import { CLASSES } from '../data/classes';
import { HelpTip } from './HelpTip';
import type { ActId, ClassId, HeroHudSnapshot } from '../sim/types';

interface ActsPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onSwitchClass: (classId: ClassId) => void;
  onTravelAct: (act: ActId) => void;
  onToggleNightfall: () => void;
}

export function ActsPanel({ hud, onClose, onSwitchClass, onTravelAct, onToggleNightfall }: ActsPanelProps) {
  return (
    <aside className="hb-drawer hb-drawer-right" aria-label="Acts & World Codex">
      <div className="hb-drawer-head">
        <div>
          <h2>World Map · Acts 1–5</h2>
          <p className="hb-drawer-sub">Active: Act {hud.actNumber} — {hud.actName}</p>
        </div>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close World Map">
          ✕
        </button>
      </div>

      <HelpTip topic="map" />

      <div className={`hb-nightfall-card ${hud.nightfall.active ? 'is-night' : ''}`}>
        <div>
          <strong>{hud.nightfall.active ? '🌙 Nightfall Active' : '☀️ Daytime Expedition'}</strong>
          <p>
            {hud.nightfall.active
              ? 'Road lanterns carve warm +10% Haste safe pools through the dark · +25% MF · 1.25× Epics · +15% foe dmg.'
              : 'Shift to twilight at any act’s campfire for glowing lantern pools and richer loot.'}
          </p>
        </div>
        <button type="button" className="hb-mini-btn is-play" onClick={onToggleNightfall}>
          {hud.nightfall.active ? '☀️ Return to Day' : '🌙 Begin Nightfall'}
        </button>
      </div>

      <div className="hb-acts-list">
        {ACTS.map((act) => {
          const isPlayableAct = act.actNumber <= 3;
          const isCurrent = hud.actNumber === act.actNumber;
          const act2Ready = act.actNumber === 2 && (hud.act1Completed || hud.level >= 10);
          const canTravel = act.actNumber === 1 || act2Ready || (act.actNumber === 3 && hud.act2Completed);
          return (
            <div
              key={act.actNumber}
              className={`hb-act-card ${isPlayableAct && canTravel ? 'is-unlocked' : 'is-locked'} ${isCurrent ? 'is-current-act' : ''}`}
            >
              <div className="hb-act-head">
                <strong style={{ color: act.paletteAccent }}>
                  Act {act.actNumber}: {act.name}
                </strong>
                <span className="hb-act-lvl">
                  {isCurrent ? '★ Active' : act.levelRange}
                </span>
              </div>
              <p className="hb-act-desc">{act.description}</p>
              <div className="hb-act-meta">
                <span>
                  <strong>Mini-Bosses:</strong> {act.miniBosses.join(', ')}
                </span>
                <span>
                  <strong>Act Boss:</strong> {act.actBoss}
                </span>
                <span className="hb-epic-line">
                  <strong>Chase Epics:</strong> {act.chaseEpics.join(' · ')}
                </span>
              </div>
              {isPlayableAct && !isCurrent && (
                <div className="hb-act-travel-row">
                  <button
                    type="button"
                    className="hb-mini-btn hb-claim-btn"
                    disabled={!canTravel}
                    onClick={() => onTravelAct(act.actNumber as ActId)}
                  >
                    {canTravel
                      ? `⛵ Travel to Act ${act.actNumber}: ${act.name}`
                      : act.actNumber === 3
                        ? '🔒 Silence the Bellkeeper to sail to Act 3'
                        : '🔒 Silence Marcus or reach Lv 10 to unlock Act 2'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="hb-classes-preview">
        <h3>Class Lineup (Shared Universal Gear)</h3>
        <div className="hb-class-chips">
          {Object.values(CLASSES).map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={!c.playable}
              onClick={() => c.playable && onSwitchClass(c.id)}
              className={`hb-class-chip ${hud.classId === c.id ? 'is-playable is-selected' : c.playable ? 'is-playable' : ''}`}
            >
              <strong>{c.name}</strong>
              <span>{hud.classId === c.id ? 'Playing' : c.playable ? 'Click to Play' : 'Coming Soon'}</span>
            </button>
          ))}
        </div>
        <p className="hb-drawer-sub hb-acts-save-hint">
          Manage, rename, or delete named save slots anytime via <kbd>Esc</kbd> → Saves.
        </p>
      </div>
    </aside>
  );
}
