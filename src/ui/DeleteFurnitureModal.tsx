import { FURNITURE_MAP } from '../data/housing';
import type { FurnitureDef } from '../data/housing';
import type { HeroHudSnapshot } from '../sim/types';

const howToGetAnother = (def: FurnitureDef): string => {
  if (def.find) return `You will have to win it from ${def.find.who} again.`;
  if (def.holiday) return 'You will have to find another one in a holiday gift.';
  if (def.source) return 'You will have to earn it again.';
  return `You will have to craft it again for ✨ ${def.dustCost} Dust.`;
};

interface DeleteFurnitureModalProps {
  asking: NonNullable<HeroHudSnapshot['deletingFurniture']>;
  onAnswer: (yes: boolean) => void;
}

/** Asked while a piece is in hand. Y and N answer it too, see the key handler in the canvas. */
export function DeleteFurnitureModal({ asking, onAnswer }: DeleteFurnitureModalProps) {
  const def = FURNITURE_MAP[asking.id];
  return (
    <div className="hb-modal-backdrop" role="alertdialog" aria-modal="true" aria-label="Delete item?" onClick={() => onAnswer(false)}>
      <div className="hb-kettle-modal hb-delete-modal" onClick={(e) => e.stopPropagation()}>
        <h2>Delete item?</h2>
        <p className="hb-kettle-modal-copy">
          {def.icon} <strong>{def.name}</strong>
          <br />
          {asking.loss === 'copy' && 'You keep the other ones.'}
          {asking.loss === 'free' && 'This one is free, so you can always put up another.'}
          {asking.loss === 'gone' && `This is your only one, and you get no Dust back. ${howToGetAnother(def)}`}
        </p>
        <div className="hb-save-actions">
          <button type="button" className="hb-mini-btn hb-delete-yes" onClick={() => onAnswer(true)}>
            Yes, delete it (Y)
          </button>
          <button type="button" className="hb-mini-btn is-play" autoFocus onClick={() => onAnswer(false)}>
            No, keep it (N)
          </button>
        </div>
      </div>
    </div>
  );
}
