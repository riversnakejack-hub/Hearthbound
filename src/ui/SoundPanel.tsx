import { SoundControls, type SoundControlsProps } from './SoundControls';

interface SoundPanelProps extends SoundControlsProps {
  onClose: () => void;
}

export function SoundPanel({ onClose, ...controls }: SoundPanelProps) {
  return (
    <aside className="hb-sound-panel" aria-label="Sound Settings">
      <div className="hb-drawer-head">
        <h2>Sound</h2>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Sound Settings">
          ✕
        </button>
      </div>
      <SoundControls {...controls} />
    </aside>
  );
}
