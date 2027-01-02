/** How the game is shown. Kept apart from the hero's save, like the volume. */
export interface ScreenSettings {
  text: 'normal' | 'large' | 'larger';
  /** No shaking screen, no ripples. */
  calmScreen: boolean;
  /** A white and dark edge around every marked spot, which no eye can mix up with the ground. */
  brightWarnings: boolean;
}

export const TEXT_SIZES: Record<ScreenSettings['text'], number> = { normal: 100, large: 112, larger: 125 };
const STORAGE_KEY = 'hearthbound.screen.v1';

export function sanitizeScreenSettings(raw: unknown, prefersCalm = false): ScreenSettings {
  const from = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof ScreenSettings, unknown>>;
  return {
    text: typeof from.text === 'string' && from.text in TEXT_SIZES ? (from.text as ScreenSettings['text']) : 'normal',
    calmScreen: typeof from.calmScreen === 'boolean' ? from.calmScreen : prefersCalm,
    brightWarnings: from.brightWarnings === true,
  };
}

let current: ScreenSettings | null = null;

/** What is set right now. Asked for every frame, so it is read from storage only once. */
export function getScreenSettings(): ScreenSettings {
  if (current) return current;
  let raw: unknown = null;
  let prefersCalm = false;
  try {
    raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    prefersCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    // No storage here: the usual settings will do
  }
  current = sanitizeScreenSettings(raw, prefersCalm);
  return current;
}

const apply = ({ text, calmScreen }: ScreenSettings) => {
  document.documentElement.style.fontSize = text === 'normal' ? '' : `${TEXT_SIZES[text]}%`;
  document.documentElement.classList.toggle('is-calm', calmScreen);
};

export const applyScreenSettings = (): void => apply(getScreenSettings());

export function setScreenSettings(next: ScreenSettings): void {
  current = next;
  apply(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: it still holds for this visit
  }
}
