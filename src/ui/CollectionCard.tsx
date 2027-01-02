import { COLLECTION_STEP, getCollection, getCollectionGifts, getCollectionShare } from '../sim/collection';
import type { HeroHudSnapshot } from '../sim/types';

interface CollectionCardProps {
  hud: HeroHudSnapshot;
  onClaim: () => void;
}

/** Everything there is to find, on one page. */
export function CollectionCard({ hud, onClaim }: CollectionCardProps) {
  const parts = getCollection(hud);
  const share = getCollectionShare(parts);
  const gifts = getCollectionGifts(hud);
  return (
    <section className="hb-codex-section hb-collection" aria-label="Collection">
      <header>
        <h3>Everything You Have Found</h3>
        <strong>{share}%</strong>
      </header>
      {parts.map((p) => {
        const isFull = p.have >= p.need;
        return (
          <div key={p.id} className={`hb-collection-row ${isFull ? 'is-full' : ''}`}>
            <span aria-hidden="true">{p.icon}</span>
            <div>
              <strong>{p.name}</strong>
              <em>{isFull ? 'All of them!' : p.where}</em>
              <div className="hb-bar hb-bar-bounty">
                <div className="hb-bar-fill" style={{ width: `${(p.have / p.need) * 100}%` }} />
              </div>
            </div>
            <span>
              {p.have}/{p.need}
            </span>
          </div>
        );
      })}
      {gifts > 0 ? (
        <button type="button" className="hb-mini-btn hb-claim-btn" onClick={onClaim}>
          Take your thank-you: 🎗️ {gifts * COLLECTION_STEP.keepsakes} · ✨ {gifts * COLLECTION_STEP.dust}
        </button>
      ) : (
        share < 100 && (
          <p className="hb-camp-note">
            Next thank-you at {(Math.floor(share / COLLECTION_STEP.percent) + 1) * COLLECTION_STEP.percent}%: 🎗️ {COLLECTION_STEP.keepsakes} · ✨ {COLLECTION_STEP.dust}
          </p>
        )
      )}
    </section>
  );
}
