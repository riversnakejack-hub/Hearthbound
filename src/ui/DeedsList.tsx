import { DEEDS, type DeedId } from '../data/deeds';
import { getDeedCount } from '../sim/deeds';
import type { HeroHudSnapshot } from '../sim/types';

interface DeedsListProps {
  hud: HeroHudSnapshot;
  onWearTitle: (id: DeedId) => void;
}

export function DeedsList({ hud, onWearTitle }: DeedsListProps) {
  const { done, title } = hud.deeds;
  return (
    <div className="hb-hub-list">
      <p className="hb-camp-note">
        {done.length} of {DEEDS.length} done. Each deed gives a title to wear under your name. Titles are only for showing off.
      </p>
      {DEEDS.map((deed) => {
        const earned = done.includes(deed.id);
        const count = earned ? null : getDeedCount(hud, deed.id);
        return (
          <div key={deed.id} className={`hb-deed-row ${earned ? 'is-earned' : ''}`}>
            <div>
              <strong>{deed.title}</strong>
              <span>{deed.task}</span>
              {deed.soon && !earned && <span>🚧 {deed.soon}</span>}
            </div>
            {earned ? (
              <button type="button" className={`hb-mini-btn ${title === deed.id ? 'hb-claim-btn' : ''}`} aria-pressed={title === deed.id} onClick={() => onWearTitle(deed.id)}>
                {title === deed.id ? 'Worn' : 'Wear'}
              </button>
            ) : (
              count &&
              !deed.soon && (
                <em>
                  {count.have}/{count.need}
                </em>
              )
            )}
          </div>
        );
      })}
    </div>
  );
}
