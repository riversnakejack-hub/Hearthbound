import { useEffect, useRef } from 'react';
import { HintSwitch } from './HintSwitch';
import { SoundControls, type SoundControlsProps } from './SoundControls';

interface PauseMenuProps extends SoundControlsProps {
  onResume: () => void;
  hintsOn: boolean;
  hintsSeen: number;
  onSetHints: (on: boolean) => void;
  onRestartHints: () => void;
}

const CONTROLS: ReadonlyArray<readonly [string, string]> = [
  ['W A S D', 'Move (or right-click)'],
  ['Space', 'Hop out of danger'],
  ['1 – 5', 'Cast spells'],
  ['Tab', 'Next target'],
  ['Q', 'Hearth Flask'],
  ['E', 'Interact'],
  ['H', 'Return to camp'],
  ['C · V', 'Gear · Vault'],
  ['N · M', 'Talents · Acts'],
  ['B · R', 'Camp · Rowan'],
];

/** A native modal dialog, so nothing behind it can be clicked or tabbed to while the game is frozen. */
export function PauseMenu({ onResume, hintsOn, hintsSeen, onSetHints, onRestartHints, ...sound }: PauseMenuProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog ref={ref} className="hb-pause" aria-label="Game Paused" onClose={onResume} onContextMenu={(e) => e.preventDefault()}>
      <h2>Paused</h2>
      <p className="hb-drawer-sub">The wood will wait for you.</p>
      <button type="button" className="hb-continue-btn" onClick={onResume} autoFocus>
        Resume <kbd>Esc</kbd>
      </button>
      <section aria-label="Sound">
        <h3>Sound</h3>
        <SoundControls {...sound} />
      </section>
      <section aria-label="Hints">
        <h3>Hints</h3>
        <HintSwitch on={hintsOn} seen={hintsSeen} onChange={onSetHints} onRestart={onRestartHints} />
      </section>
      <section aria-label="Controls">
        <h3>Controls</h3>
        <dl>
          {CONTROLS.map(([keys, action]) => (
            <div key={keys}>
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
      </section>
    </dialog>
  );
}
