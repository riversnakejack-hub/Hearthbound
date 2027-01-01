import type { HeroHudSnapshot } from '../sim/types';

interface HintCardProps {
  hint: NonNullable<HeroHudSnapshot['hint']>;
  onDismiss: () => void;
  onTurnOff: () => void;
}

/** One first-time hint. Goes away by itself, so nothing has to be clicked in the middle of a walk. */
export function HintCard({ hint, onDismiss, onTurnOff }: HintCardProps) {
  return (
    <aside key={hint.id} className="hb-hint" role="status" aria-label="Hint">
      <strong>
        <span aria-hidden="true">{hint.icon}</span> {hint.title}
      </strong>
      <p>{hint.text}</p>
      <div>
        <button type="button" className="hb-mini-btn hb-claim-btn" onClick={onDismiss}>
          Got it <kbd>G</kbd>
        </button>
        <button type="button" className="hb-hint-off" onClick={onTurnOff}>
          Turn hints off
        </button>
      </div>
    </aside>
  );
}
