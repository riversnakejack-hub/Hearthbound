import { useEffect, useRef, useState } from 'react';
import { HintSwitch } from './HintSwitch';
import { SoundControls, type SoundControlsProps } from './SoundControls';

interface PauseMenuProps extends SoundControlsProps {
  onResume: () => void;
  hintsOn: boolean;
  hintsSeen: number;
  onSetHints: (on: boolean) => void;
  onRestartHints: () => void;
  onExportSave: () => string | null;
  onImportSave: (rawText: string) => { ok: boolean; message: string };
}

const CONTROLS: ReadonlyArray<readonly [string, string]> = [
  ['W A S D', 'Move (or hold right-click)'],
  ['Space', 'Hop out of danger'],
  ['1 – 6', 'Cast spells & 2m Ultimate (hold 1 to repeat)'],
  ['Tab', 'Next target'],
  ['Q', 'Hearth Flask'],
  ['E', 'Interact / Fish / Dig'],
  ['H · T', 'Camp Hearthstone · Waystone Travel'],
  ['C · V · O', 'Gear · Vault · Orin’s Forge'],
  ['N · J · M', 'Talents · Quests · Acts'],
  ['B · R · G', 'Camp Hub · Rowan · Dismiss Hint'],
];

/** A native modal dialog, so nothing behind it can be clicked or tabbed to while the game is frozen. */
export function PauseMenu({
  onResume,
  hintsOn,
  hintsSeen,
  onSetHints,
  onRestartHints,
  onExportSave,
  onImportSave,
  ...sound
}: PauseMenuProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [backupNote, setBackupNote] = useState<string | null>(null);

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  const handleDownloadBackup = () => {
    const json = onExportSave();
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hearthbound-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNote('✓ Save backup downloaded.');
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const res = onImportSave(text);
    setBackupNote(res.ok ? `✓ ${res.message}` : `✕ ${res.message}`);
  };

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
      <section aria-label="Save Backup">
        <h3>Save Backup</h3>
        <div className="hb-backup-row">
          <button type="button" className="hb-mini-btn" onClick={handleDownloadBackup}>
            ⬇ Download Save (.json)
          </button>
          <button type="button" className="hb-mini-btn" onClick={() => fileRef.current?.click()}>
            ⬆ Restore Backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              void handleRestoreFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
        {backupNote && <p className="hb-backup-note">{backupNote}</p>}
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
