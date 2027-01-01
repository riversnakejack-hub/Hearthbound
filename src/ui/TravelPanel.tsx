import type { HeroHudSnapshot } from '../sim/types';

interface TravelPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onTravel: (stopId: string) => void;
}

export function TravelPanel({ hud, onClose, onTravel }: TravelPanelProps) {
  const lit = hud.travelStops.filter((s) => s.lit).length;
  return (
    <aside className="hb-drawer hb-drawer-right" aria-label="Waystone Travel">
      <div className="hb-drawer-head">
        <div>
          <h2>Waystones · {hud.actName}</h2>
          <p className="hb-drawer-sub">
            {lit} of {hud.travelStops.length} places open
          </p>
        </div>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Waystone Travel">
          ✕
        </button>
      </div>

      <div className="hb-travel-list">
        {hud.travelStops.map((stop) =>
          stop.lit ? (
            <button key={stop.id} type="button" className="hb-travel-stop" onClick={() => onTravel(stop.id)}>
              <span className="hb-travel-mark" aria-hidden="true">
                ✦
              </span>
              <span className="hb-travel-text">
                <strong>{stop.name}</strong>
                <span>{stop.levelLabel}</span>
              </span>
            </button>
          ) : (
            <div key={stop.id} className="hb-travel-stop is-unlit">
              <span className="hb-travel-mark" aria-hidden="true">
                ✧
              </span>
              <span className="hb-travel-text">
                <strong>{stop.name}</strong>
                <span>{stop.levelLabel} · Find this waystone and light it first</span>
              </span>
            </div>
          ),
        )}
      </div>
    </aside>
  );
}
