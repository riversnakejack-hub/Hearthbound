import type { HeroHudSnapshot, MinimapBlip, Vec2 } from '../sim/types';
import { BLIP_STYLE, MapDrawing, PLACES } from './MapDrawing';

interface MapPanelProps {
  hud: HeroHudSnapshot;
  pin: Vec2 | null;
  onPin: (at: Vec2 | null) => void;
  onClose: () => void;
}

const LEGEND: ReadonlyArray<[MinimapBlip['kind'], string]> = [
  ['hero', 'You'],
  ['quest', 'Your story'],
  ['wanted', 'Wanted elite'],
  ['treasure', 'Treasure map'],
  ['actboss', 'Act boss'],
  ['miniboss', 'Big foes'],
  ['champion', 'Champions'],
  ['mob', 'Foes'],
  ['chest', 'Chests'],
  ['herb', 'Dewleaf'],
  ['fish', 'Fishing'],
  ['event', 'Something going on'],
  ['portal', 'Ways in'],
  ['waystone', 'Waystones'],
  ['shrine', 'Shrines'],
  ['door', 'Shut doors'],
  ['loot', 'Loot on the ground'],
  ['campfire', 'Camp'],
];
const FOES: ReadonlySet<MinimapBlip['kind']> = new Set(['mob', 'champion', 'miniboss', 'actboss', 'wanted']);

/** The whole act on one page: names, what is left, and a pin to walk to. */
export function MapPanel({ hud, pin, onPin, onClose }: MapPanelProps) {
  const blips = hud.minimapBlips;
  const places = PLACES[hud.currentArea] ?? [];
  const near = (b: MinimapBlip) => places.reduce((best, p) => (Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(best.x - b.x, best.y - b.y) ? p : best), places[0]);
  const left = new Map(places.map((p) => [p.id, { foes: 0, chests: 0 }]));
  if (places.length > 0) {
    for (const b of blips) {
      const row = left.get(near(b).id)!;
      if (FOES.has(b.kind)) row.foes += 1;
      else if (b.kind === 'chest') row.chests += 1;
    }
  }
  return (
    <aside className="hb-drawer hb-big-map" aria-label="Map">
      <div className="hb-drawer-head">
        <div>
          <h2>🗺️ {hud.subZoneName}</h2>
          <p className="hb-drawer-sub">Click anywhere to stick a pin in it. It shows on the small map, too.</p>
        </div>
        <div className="hb-head-actions">
          {pin && (
            <button type="button" className="hb-mini-btn" onClick={() => onPin(null)}>
              Take the pin out
            </button>
          )}
          <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Map">
            ✕
          </button>
        </div>
      </div>
      <div className="hb-big-map-body">
        <MapDrawing
          currentArea={hud.currentArea}
          areaWidth={hud.areaWidth}
          areaHeight={hud.areaHeight}
          blips={blips}
          cottageRoom={hud.cottageRoom}
          housing={hud.housing}
          quest={hud.quest}
          tide={hud.tideState}
          pin={pin}
          isBig
          onPick={hud.currentArea === 'player_cottage' ? undefined : onPin}
        />
        <div className="hb-map-side">
          <ul className="hb-map-legend">
            {LEGEND.map(([kind, label]) => {
              const count = blips.filter((b) => b.kind === kind).length;
              return count > 0 ? (
                <li key={kind}>
                  <i style={{ background: BLIP_STYLE[kind].fill }} />
                  {label}
                  {count > 1 && <b>{count}</b>}
                </li>
              ) : null;
            })}
          </ul>
          {places.length > 0 && (
            <ul className="hb-map-places" aria-label="What is left where">
              {places.map((p) => {
                const { foes, chests } = left.get(p.id)!;
                return (
                  <li key={p.id} className={foes + chests === 0 ? 'is-quiet' : ''}>
                    <span>{p.name}</span>
                    <em>{foes + chests === 0 ? '✓ all quiet' : [foes > 0 && `⚔️ ${foes}`, chests > 0 && `🧰 ${chests}`].filter(Boolean).join('  ')}</em>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}
