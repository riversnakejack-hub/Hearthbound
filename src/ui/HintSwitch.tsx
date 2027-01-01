interface HintSwitchProps {
  on: boolean;
  /** How many of them were shown so far. */
  seen?: number;
  onChange: (on: boolean) => void;
  onRestart?: () => void;
}

/** The on and off switch for first-time hints, on the title screen and in the pause menu. */
export function HintSwitch({ on, seen = 0, onChange, onRestart }: HintSwitchProps) {
  return (
    <div className="hb-hint-switch">
      <label>
        <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
        <span>
          <strong>First-time hints</strong>
          <em>Explains each thing once, the first time you meet it.</em>
        </span>
      </label>
      {onRestart && on && seen > 0 && (
        <button type="button" className="hb-mini-btn" onClick={onRestart}>
          Show all again
        </button>
      )}
    </div>
  );
}
