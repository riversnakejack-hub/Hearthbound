import type { HeroHudSnapshot } from '../sim/types';

interface LetterCardProps {
  letter: NonNullable<HeroHudSnapshot['openLetter']>;
  onClose: () => void;
}

/** A letter out of a bottle. Walking away folds it up too. */
export function LetterCard({ letter, onClose }: LetterCardProps) {
  return (
    <aside key={letter.title} className="hb-letter" role="status" aria-label="Letter">
      <strong>{letter.title}</strong>
      <p>{letter.text}</p>
      <div>
        <span>
          🍾 {letter.read} / {letter.total} letters found
        </span>
        <button type="button" className="hb-mini-btn hb-claim-btn" onClick={onClose}>
          Fold it up
        </button>
      </div>
    </aside>
  );
}
