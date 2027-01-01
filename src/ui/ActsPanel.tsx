import { ACTS } from '../data/acts';
import { CLASSES } from '../data/classes';
import type { ClassId, HeroHudSnapshot } from '../sim/types';

interface ActsPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onSwitchClass: (classId: ClassId) => void;
  onResetSave: () => void;
}

export function ActsPanel({ hud, onClose, onSwitchClass, onResetSave }: ActsPanelProps) {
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

      <div className="hb-acts-list">
        {ACTS.map((act) => {
          const act2Ready = act.actNumber === 2 && hud.act1Completed;
          return (
            <div
              key={act.actNumber}
              className={`hb-act-card ${act.unlocked || act2Ready ? 'is-unlocked' : 'is-locked'}`}
            >
              <div className="hb-act-head">
                <strong style={{ color: act.paletteAccent }}>
                  Act {act.actNumber}: {act.name}
                </strong>
                <span className="hb-act-lvl">
                  {act2Ready ? '★ Unlocked (Next Build)' : act.levelRange}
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
        <button type="button" className="hb-mini-btn hb-danger-btn" onClick={onResetSave}>
          Reset Local Save
        </button>
      </div>
    </aside>
  );
}
