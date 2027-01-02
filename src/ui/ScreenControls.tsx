import { useState } from 'react';
import { getScreenSettings, setScreenSettings, type ScreenSettings } from '../render/screenSettings';

const SIZES: ReadonlyArray<{ id: ScreenSettings['text']; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'large', label: 'Large' },
  { id: 'larger', label: 'Largest' },
];

const SWITCHES = [
  { key: 'calmScreen', title: 'Calm screen', text: 'No shaking and no ripples, however hard something lands.' },
  { key: 'brightWarnings', title: 'Bright warning edges', text: 'A white and dark edge around every spot a boss is about to hit.' },
] as const;

/** Text size, motion and warnings. */
export function ScreenControls() {
  const [settings, setSettings] = useState(getScreenSettings);
  const change = (part: Partial<ScreenSettings>) => {
    const next = { ...settings, ...part };
    setSettings(next);
    setScreenSettings(next);
  };
  return (
    <>
      <div className="hb-text-size" role="group" aria-label="Text size">
        <span>Text size</span>
        {SIZES.map(({ id, label }) => (
          <button key={id} type="button" className={`hb-mini-btn ${settings.text === id ? 'hb-claim-btn' : ''}`} aria-pressed={settings.text === id} onClick={() => change({ text: id })}>
            {label}
          </button>
        ))}
      </div>
      {SWITCHES.map(({ key, title, text }) => (
        <div key={key} className="hb-hint-switch hb-screen-switch">
          <label>
            <input type="checkbox" role="switch" checked={settings[key]} onChange={(e) => change({ [key]: e.target.checked })} />
            <span>
              <strong>{title}</strong>
              <em>{text}</em>
            </span>
          </label>
        </div>
      ))}
    </>
  );
}
