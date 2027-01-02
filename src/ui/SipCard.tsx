import type { HeroHudSnapshot } from '../sim/types';
import type { SipId } from '../sim/kettleSips';

interface SipCardProps {
  kettle: HeroHudSnapshot['deepKettle'];
  onTake: (id: SipId) => void;
}

/** One of three swigs, chosen whenever you like while you are down there. */
export function SipCard({ kettle, onTake }: SipCardProps) {
  return (
    <aside className="hb-sips" role="group" aria-label="Choose a sip">
      <strong>The Kettle offers you a sip{kettle.sipsWaiting > 1 ? ` (${kettle.sipsWaiting} to choose)` : ''}</strong>
      <div>
        {kettle.sipOffer.map((s) => (
          <button key={s.id} type="button" className={s.isWild ? 'is-wild' : ''} onClick={() => onTake(s.id)}>
            <span aria-hidden="true">{s.icon}</span>
            <b>{s.name}</b>
            <em>{s.text}</em>
          </button>
        ))}
      </div>
      <small>It lasts until you climb out.</small>
    </aside>
  );
}
