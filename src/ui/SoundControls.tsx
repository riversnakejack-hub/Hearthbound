import type { AudioSettings } from '../audio/audioSettings';

export interface SoundControlsProps {
  settings: AudioSettings;
  onChange: (next: AudioSettings) => void;
  /** Plays a sample once an effects slider is let go. */
  onPreviewEffects: () => void;
}

const SLIDERS = [
  { key: 'overall', label: 'Overall' },
  { key: 'music', label: 'Music' },
  { key: 'effects', label: 'Effects' },
] as const;

const SLIDER_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);

export function SoundControls({ settings, onChange, onPreviewEffects }: SoundControlsProps) {
  return (
    <>
      {SLIDERS.map(({ key, label }) => (
        <label key={key} className={`hb-sound-row ${settings.muted ? 'is-muted' : ''}`}>
          <span>{label}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings[key]}
            style={{ '--fill': `${settings[key]}%` } as React.CSSProperties}
            onChange={(e) => onChange({ ...settings, [key]: Number(e.target.value), muted: false })}
            // Arrow keys move the slider, not the hero
            onKeyDown={(e) => SLIDER_KEYS.has(e.key) && e.stopPropagation()}
            onPointerUp={(e) => {
              // Hands the keyboard straight back to the game
              e.currentTarget.blur();
              if (key !== 'music') onPreviewEffects();
            }}
          />
          <output>{settings[key]}</output>
        </label>
      ))}
      <button
        type="button"
        className="hb-mini-btn"
        aria-pressed={settings.muted}
        onClick={() => onChange({ ...settings, muted: !settings.muted })}
      >
        {settings.muted ? '🔇 Turn sound back on' : '🔊 Mute everything'}
      </button>
    </>
  );
}
