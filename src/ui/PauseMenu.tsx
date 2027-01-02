import { askBrowserToKeepSaves, describeBackup, noteBackup, readLastBackup } from './keepSaves';
import { useEffect, useRef, useState } from 'react';
import { CLASSES } from '../data/classes';
import { WORLD_TIERS } from '../sim/difficulty';
import { formatSavedAgo, getActiveSaveSlot, type SaveSettings, type SaveVault } from '../sim/saveSlots';
import { HintSwitch } from './HintSwitch';
import { ScreenControls } from './ScreenControls';
import { SoundControls, type SoundControlsProps } from './SoundControls';

interface PauseMenuProps extends SoundControlsProps {
  onResume: () => void;
  hintsOn: boolean;
  hintsSeen: number;
  onSetHints: (on: boolean) => void;
  onRestartHints: () => void;
  vault: SaveVault;
  onSaveNow: () => { ok: boolean; slotName: string };
  onSaveAs: (name: string) => { ok: boolean; slotName: string };
  onLoadSlot: (slotId: string) => void;
  onRenameSlot: (slotId: string, newName: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onUpdateSaveSettings: (patch: Partial<SaveSettings>) => void;
  onReturnToTitle: () => void;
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
  ['X', 'Cast a line at any water'],
  ['H · T', 'Camp Hearthstone · Waystone Travel'],
  ['C · V · O', 'Gear · Vault · Orin’s Forge'],
  ['N · J · M', 'Talents · Quests · Acts'],
  ['L', 'The big map'],
  ['B · R · G', 'Camp Hub · Rowan · Dismiss Hint'],
];

/** A native modal dialog, so nothing behind it can be clicked or tabbed to while the game is frozen. */
export function PauseMenu({
  onResume,
  hintsOn,
  hintsSeen,
  onSetHints,
  onRestartHints,
  vault,
  onSaveNow,
  onSaveAs,
  onLoadSlot,
  onRenameSlot,
  onDeleteSlot,
  onUpdateSaveSettings,
  onReturnToTitle,
  onExportSave,
  onImportSave,
  ...sound
}: PauseMenuProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'saves' | 'audio' | 'controls'>('saves');
  const [backupNote, setBackupNote] = useState<string | null>(null);
  const [saveAsDraft, setSaveAsDraft] = useState('');
  const [renamingActive, setRenamingActive] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeSlot = getActiveSaveSlot(vault);

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  const handleSaveNow = () => {
    const res = onSaveNow();
    setBackupNote(res.ok ? `✓ Saved “${res.slotName}” just now.` : '✕ Could not save right now.');
  };

  const handleSaveAs = () => {
    const targetName = saveAsDraft.trim() || `${activeSlot?.name ?? 'Expedition'} Copy`;
    const res = onSaveAs(targetName);
    if (res.ok) {
      setSaveAsDraft('');
      setBackupNote(`✓ Created named save “${res.slotName}”.`);
    }
  };

  const backup = describeBackup(readLastBackup(), Date.now(), activeSlot?.level ?? 1);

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
    noteBackup();
    askBrowserToKeepSaves(true);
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
      <div className="hb-pause-head">
        <h2>Paused</h2>
        <p className="hb-drawer-sub">The wood will wait for you.</p>
      </div>
      <div className="hb-pause-top-actions">
        <button type="button" className="hb-continue-btn" onClick={onResume} autoFocus>
          Resume <kbd>Esc</kbd>
        </button>
        <button type="button" className="hb-mini-btn hb-title-return-btn" onClick={onReturnToTitle}>
          🏠 Title / New Character
        </button>
      </div>

      <div className="hb-tab-strip hb-tab-three" role="tablist" aria-label="Pause Menu Sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'saves'}
          className={`hb-tab-btn ${tab === 'saves' ? 'is-active' : ''}`}
          onClick={() => setTab('saves')}
        >
          💾 Saves ({vault.slots.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'audio'}
          className={`hb-tab-btn ${tab === 'audio' ? 'is-active' : ''}`}
          onClick={() => setTab('audio')}
        >
          🔊 Sound &amp; Screen
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'controls'}
          className={`hb-tab-btn ${tab === 'controls' ? 'is-active' : ''}`}
          onClick={() => setTab('controls')}
        >
          ⌨️ Controls
        </button>
      </div>

      {tab === 'saves' && (
        <section aria-label="Save and Load">
          <div className="hb-active-save-bar">
            {renamingActive && activeSlot ? (
              <form
                className="hb-save-rename-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (renameDraft.trim()) onRenameSlot(activeSlot.id, renameDraft);
                  setRenamingActive(false);
                }}
              >
                <input
                  type="text"
                  value={renameDraft}
                  maxLength={36}
                  autoFocus
                  onChange={(e) => setRenameDraft(e.target.value)}
                />
                <button type="submit" className="hb-mini-btn">
                  OK
                </button>
              </form>
            ) : (
              <div className="hb-active-save-info">
                <strong>{activeSlot ? activeSlot.name : 'Unsaved Expedition'}</strong>
                <span>
                  {activeSlot
                    ? `Saved ${formatSavedAgo(activeSlot.savedAtMs)} · Lv ${activeSlot.level} ${CLASSES[activeSlot.classId].name}`
                    : 'Click Save Now to name & store this character'}
                </span>
              </div>
            )}
            <div className="hb-active-save-btns">
              <button type="button" className="hb-mini-btn is-play" onClick={handleSaveNow}>
                💾 Save Now
              </button>
              {activeSlot && !renamingActive && (
                <button
                  type="button"
                  className="hb-mini-btn"
                  onClick={() => {
                    setRenameDraft(activeSlot.name);
                    setRenamingActive(true);
                  }}
                >
                  ✎ Rename
                </button>
              )}
            </div>
          </div>

          <form
            className="hb-save-as-row"
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveAs();
            }}
          >
            <input
              type="text"
              className="hb-save-input"
              placeholder="Save as new named slot (e.g. Before Marcus)..."
              maxLength={36}
              value={saveAsDraft}
              onChange={(e) => setSaveAsDraft(e.target.value)}
              aria-label="Save As Slot Name"
            />
            <button type="submit" className="hb-mini-btn">
              📑 Save As
            </button>
          </form>

          <div className="hb-autosave-toggles">
            <label className="hb-check-row">
              <input
                type="checkbox"
                checked={vault.settings.autosaveEnabled}
                onChange={(e) => onUpdateSaveSettings({ autosaveEnabled: e.target.checked })}
              />
              <span>Autosave while playing (uncheck for manual checkpoints)</span>
            </label>
            <label className="hb-check-row">
              <input
                type="checkbox"
                checked={vault.settings.autosaveOnActClear}
                onChange={(e) => onUpdateSaveSettings({ autosaveOnActClear: e.target.checked })}
              />
              <span>Autosave named milestone snapshot on Act Clear</span>
            </label>
          </div>

          {vault.slots.length > 0 && (
            <div className="hb-pause-slots">
              {vault.slots.map((slot) => (
                <div key={slot.id} className={`hb-pause-slot-row ${slot.id === vault.activeSlotId ? 'is-active' : ''}`}>
                  <div className="hb-pause-slot-text">
                    <strong>{slot.name}</strong>
                    <span>
                      Lv {slot.level} {CLASSES[slot.classId].name} ·{' '}
                      <em className="hb-nowrap">{WORLD_TIERS[slot.worldTier].badge}</em> · {formatSavedAgo(slot.savedAtMs)}
                    </span>
                  </div>
                  <div className="hb-save-actions">
                    <button type="button" className="hb-mini-btn is-play" onClick={() => onLoadSlot(slot.id)}>
                      Load
                    </button>
                    {confirmDeleteId === slot.id ? (
                      <button
                        type="button"
                        className="hb-mini-btn is-danger"
                        onClick={() => {
                          onDeleteSlot(slot.id);
                          setConfirmDeleteId(null);
                        }}
                      >
                        Sure?
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="hb-mini-btn"
                        title="Delete save slot"
                        onClick={() => setConfirmDeleteId(slot.id)}
                      >
                        🗑
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="hb-backup-row">
            <button type="button" className="hb-mini-btn" onClick={handleDownloadBackup}>
              ⬇ Download Save (.json)
            </button>
            <button type="button" className="hb-mini-btn" onClick={() => fileRef.current?.click()}>
              ⬆ Restore Backup (New Slot)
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
          <p className={`hb-backup-age ${backup.isDue ? 'is-due' : ''}`}>{backup.text}</p>
          {backupNote && <p className="hb-backup-note">{backupNote}</p>}
        </section>
      )}

      {tab === 'audio' && (
        <>
          <section aria-label="Sound">
            <h3>Sound</h3>
            <SoundControls {...sound} />
          </section>
          <section aria-label="Screen">
            <h3>Screen</h3>
            <ScreenControls />
          </section>
          <section aria-label="Hints">
            <h3>Hints</h3>
            <HintSwitch on={hintsOn} seen={hintsSeen} onChange={onSetHints} onRestart={onRestartHints} />
          </section>
        </>
      )}

      {tab === 'controls' && (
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
      )}
    </dialog>
  );
}
