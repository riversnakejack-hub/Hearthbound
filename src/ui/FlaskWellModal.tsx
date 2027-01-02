import { FLASKS } from '../data/flasks';
import type { FlaskId } from '../sim/types';

interface FlaskWellModalProps {
  flask: FlaskId;
  onChoose: (id: FlaskId) => void;
  onClose: () => void;
}

/** What the well puts in the Hearth Flask. Free, and changed as often as the hero likes. */
export function FlaskWellModal({ flask, onChoose, onClose }: FlaskWellModalProps) {
  return (
    <div className="hb-modal-backdrop" role="dialog" aria-modal="true" aria-label="The Flask Well" onClick={onClose}>
      <div className="hb-kettle-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hb-drawer-head">
          <div>
            <h2>🧪 The Flask Well</h2>
            <p className="hb-drawer-sub">What should be in your Hearth Flask? Free, and you can change your mind whenever you are at camp.</p>
          </div>
          <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close the Flask Well">
            ✕
          </button>
        </div>
        <div className="hb-flask-choices">
          {FLASKS.map((f) => (
            <button key={f.id} type="button" className={`hb-flask-choice ${f.id === flask ? 'is-selected' : ''}`} aria-pressed={f.id === flask} onClick={() => onChoose(f.id)}>
              <span className="hb-flask-choice-icon">{f.icon}</span>
              <span>
                <strong>
                  {f.name}
                  {f.id === flask && <em> in your flask</em>}
                </strong>
                <span>{f.text}</span>
                <small>
                  {f.goodFor} One more {f.charges === 1 ? 'gulp' : 'sip'} for every {f.killsPerCharge} foes, or full again at the fire.
                </small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
