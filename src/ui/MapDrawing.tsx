import type { MouseEvent } from 'react';
import { ACT2_CLEARINGS, ACT2_HEIGHT, ACT2_WATER_POOLS, ACT2_WIDTH, BELFRY_GATE_X, BELFRY_GATE_Y } from '../sim/act2World';
import { getEastShore, getNorthShore, getSouthShore, getWestShore, GULL_ROCK, isSandbarDry, SANDBAR } from '../sim/act3Shore';
import { ACT3_CLEARINGS, ACT3_HEIGHT, ACT3_TIDE_POOLS, ACT3_WIDTH, LIGHTHOUSE_GATE_X, LIGHTHOUSE_GATE_Y } from '../sim/act3World';
import { GARDEN_DOOR, GARDEN_PLOT_SPOTS, HOME_ROOMS } from '../data/housing';
import { VISITOR_POS } from '../data/visitors';
import { getPlotProgress } from '../sim/housing';
import { ACT1_BRIDGES, ACT1_CLEARINGS, CREEK_CENTER_X, SERPENT_GATE_X, SERPENT_GATE_Y, WORLD_HEIGHT, WORLD_WIDTH } from '../sim/world';
import type { Act1QuestState, AreaId, HeroHudSnapshot, HomeRoomId, HousingState, MinimapBlip, Vec2 } from '../sim/types';
import { isSecondFloor, SECOND_FLOORS } from '../sim/secondFloors';

export interface MapDrawingProps {
  currentArea: AreaId;
  areaWidth: number;
  areaHeight: number;
  blips: readonly MinimapBlip[];
  cottageRoom?: HomeRoomId;
  housing?: HousingState;
  quest: Act1QuestState;
  tide: HeroHudSnapshot['tideState'];
  /** Where the hero wants to go. */
  pin?: Vec2 | null;
  /** The big map has room for the names of places. */
  isBig?: boolean;
  /** Where on the map was pressed, in the world. */
  onPick?: (at: Vec2) => void;
}

const MAP_W = 204;
const DEFAULT_MAP_H = 132;
const ACT1_MAP_H = Math.round((MAP_W * WORLD_HEIGHT) / WORLD_WIDTH);
const ACT2_MAP_H = Math.round((MAP_W * ACT2_HEIGHT) / ACT2_WIDTH);

const ACT3_MAP_H = Math.round((MAP_W * ACT3_HEIGHT) / ACT3_WIDTH);
const COAST_SCALE = MAP_W / ACT3_WIDTH;
/** The coastline, in map pixels. */
const COASTLINE = (() => {
  const pts: string[] = [];
  const add = (x: number, y: number) => pts.push(`${(x * COAST_SCALE).toFixed(1)},${(y * COAST_SCALE).toFixed(1)}`);
  for (let x = 110; x <= 4560; x += 90) add(x, getNorthShore(x));
  for (let y = 440; y <= 3450; y += 120) add(getEastShore(y), y);
  for (let x = 4560; x >= 110; x -= 90) add(x, getSouthShore(x));
  for (let y = 3450; y >= 440; y -= 120) add(getWestShore(y), y);
  return pts.join(' ');
})();

export const BLIP_STYLE: Record<MinimapBlip['kind'], { fill: string; r: number }> = {
  campfire: { fill: '#ffad42', r: 4.2 },
  waystone: { fill: '#6ff5dd', r: 3.6 },
  shrine: { fill: '#ff9642', r: 3.6 },
  portal: { fill: '#99f7c8', r: 4.2 },
  hero: { fill: '#ffffff', r: 4 },
  mob: { fill: '#e0665c', r: 2.1 },
  champion: { fill: '#8fd0ff', r: 2.9 },
  miniboss: { fill: '#f7c96d', r: 3.8 },
  event: { fill: '#ffe27a', r: 3.6 },
  actboss: { fill: '#ff5252', r: 4.8 },
  loot: { fill: '#c97dff', r: 2.8 },
  herb: { fill: '#6ef096', r: 1.9 },
  chest: { fill: '#ffd966', r: 2.9 },
  quest: { fill: '#ffd21f', r: 4.6 },
  door: { fill: '#c98a4a', r: 3.4 },
  treasure: { fill: '#ff5b4d', r: 5 },
  fish: { fill: '#7fd4f2', r: 3.2 },
  wanted: { fill: '#ff8a3d', r: 5 },
};

const CLEARING_FILL: Record<string, string> = { rattlesnake_den: '#433e2b', moonmoss_hollow: '#1f4f57', old_mill: '#55502c', belfry_approach: '#2c3c45', lily_market: '#235a58', glass_gardens: '#2f5a3e' };

/** At home the map shows one room, and that one as big as it goes. */
function getHomeViewBox(room: HomeRoomId, mapW: number, mapH: number): string {
  const { xMin, xMax, yMin, yMax } = HOME_ROOMS[room];
  const sx = MAP_W / mapW;
  const sy = DEFAULT_MAP_H / mapH;
  return [xMin * sx - 8, yMin * sy - 8, (xMax - xMin) * sx + 16, (yMax - yMin) * sy + 16].join(' ');
}

/** The room the hero is in, or the garden with its beds. */
function HomePlan({ room, housing, mapW, mapH }: { room: HomeRoomId; housing?: HousingState; mapW: number; mapH: number }) {
  const { xMin, xMax, yMin, yMax } = HOME_ROOMS[room];
  const sx = MAP_W / mapW;
  const sy = DEFAULT_MAP_H / mapH;
  const isGarden = room === 'garden';
  return (
    <g>
      <rect x={xMin * sx} y={yMin * sy} width={(xMax - xMin) * sx} height={(yMax - yMin) * sy} rx="4" fill={isGarden ? '#25442b' : '#3a2a1e'} stroke={isGarden ? '#8f6b47' : '#d9a84e'} strokeWidth="1.4" />
      {isGarden &&
        GARDEN_PLOT_SPOTS.map((spot) => {
          const plot = housing?.plots[spot.index];
          const isReady = Boolean(plot?.seedId && getPlotProgress(plot).ready);
          return <circle key={spot.index} cx={spot.x * sx} cy={spot.y * sy} r={isReady ? 3.5 : 2.5} fill={isReady ? '#8df5a6' : plot?.seedId ? '#d9b55c' : '#5e4633'} stroke="#17100c" strokeWidth="0.8" />;
        })}
      {room === 'main' && <rect x={GARDEN_DOOR.x * sx - 3} y={GARDEN_DOOR.yMin * sy} width="3.5" height={(GARDEN_DOOR.yMax - GARDEN_DOOR.yMin) * sy} fill="#8df5a6" />}
      {room === 'main' && housing?.visitor && <circle cx={VISITOR_POS.x * sx} cy={VISITOR_POS.y * sy} r="3.8" fill="#ffe27a" stroke="#17100c" strokeWidth="1" />}
    </g>
  );
}

export const PLACES: Partial<Record<AreaId, ReadonlyArray<{ id: string; name: string; x: number; y: number; radius: number; levelLabel: string }>>> = {
  overworld: ACT1_CLEARINGS,
  act2_overworld: ACT2_CLEARINGS,
  act3_overworld: ACT3_CLEARINGS,
};

/** The map itself, for the corner of the screen and for the big one. */
export function MapDrawing({ currentArea, areaWidth, areaHeight, blips, cottageRoom = 'main', housing, quest, tide, pin, isBig = false, onPick }: MapDrawingProps) {
  const isAct1Overworld = currentArea === 'overworld';
  const isAct2Overworld = currentArea === 'act2_overworld';
  const isCoast = currentArea === 'act3_overworld';
  const MAP_H = isCoast ? ACT3_MAP_H : isAct1Overworld ? ACT1_MAP_H : isAct2Overworld ? ACT2_MAP_H : DEFAULT_MAP_H;
  const mapW = isCoast ? ACT3_WIDTH : isAct1Overworld ? WORLD_WIDTH : isAct2Overworld ? ACT2_WIDTH : areaWidth;
  const mapH = isCoast ? ACT3_HEIGHT : isAct1Overworld ? WORLD_HEIGHT : isAct2Overworld ? ACT2_HEIGHT : areaHeight;
  const creekX = (CREEK_CENTER_X / WORLD_WIDTH) * MAP_W;
  const gateX = (SERPENT_GATE_X / WORLD_WIDTH) * MAP_W;
  const gateY = (SERPENT_GATE_Y / WORLD_HEIGHT) * MAP_H;
  const belfryGateX = (BELFRY_GATE_X / ACT2_WIDTH) * MAP_W;
  const belfryGateY = (BELFRY_GATE_Y / ACT2_HEIGHT) * MAP_H;

  // The same dots on a map four times as wide would be far too big
  const dot = isBig ? 0.62 : 1;
  const nameSpots: Array<Vec2 & { name: string }> = [];
  for (const z of (isBig && PLACES[currentArea]) || []) {
    const spot = { name: z.name, x: (z.x / mapW) * MAP_W, y: ((z.y - z.radius) / mapH) * MAP_H + 1 };
    // Under its circle, when a neighbor's name is already up there
    if (nameSpots.some((o) => Math.abs(o.y - spot.y) < 5 && Math.abs(o.x - spot.x) < (o.name.length + z.name.length) * 1.25)) spot.y = ((z.y + z.radius) / mapH) * MAP_H + 4;
    nameSpots.push(spot);
  }
  const toWorld = (e: MouseEvent<SVGSVGElement>): Vec2 => {
    // The drawing may be narrower than its box, so the browser has to do the sums
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()?.inverse());
    const within = (v: number, most: number) => Math.min(1, Math.max(0, v / most));
    return { x: within(at.x, MAP_W) * mapW, y: within(at.y, MAP_H) * mapH };
  };
  return (
    <svg viewBox={currentArea === 'player_cottage' ? getHomeViewBox(cottageRoom, mapW, mapH) : `0 0 ${MAP_W} ${MAP_H}`} className={isBig ? 'hb-big-map-svg' : 'hb-minimap-svg'} style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }} onClick={onPick && ((e) => onPick(toWorld(e)))}>
      <rect x="0" y="0" width={MAP_W} height={MAP_H} rx="6" fill={isCoast ? '#1e5c66' : isAct1Overworld ? '#121d18' : isAct2Overworld ? '#0f2026' : '#181513'} />
      {isCoast ? (
        <>
          <ellipse cx={GULL_ROCK.x * COAST_SCALE} cy={GULL_ROCK.y * COAST_SCALE} rx={GULL_ROCK.rx * COAST_SCALE} ry={GULL_ROCK.ry * COAST_SCALE} fill="#8a6b42" />
          <line
            x1={SANDBAR.from.x * COAST_SCALE}
            y1={SANDBAR.from.y * COAST_SCALE}
            x2={SANDBAR.to.x * COAST_SCALE}
            y2={SANDBAR.to.y * COAST_SCALE}
            stroke="#d8b274"
            strokeWidth="4"
            strokeLinecap="round"
            opacity={tide && isSandbarDry(tide.level) ? 1 : 0.2}
          />
          <polygon points={COASTLINE} fill="#7a5e3a" stroke="#caa465" strokeWidth="1" strokeLinejoin="round" />
          {ACT3_CLEARINGS.map((z) => (
            <circle key={z.id} cx={z.x * COAST_SCALE} cy={z.y * COAST_SCALE} r={z.radius * COAST_SCALE} fill="#957446" opacity="0.85" />
          ))}
          {ACT3_TIDE_POOLS.map((p) => (
            <ellipse key={p.id} cx={p.x * COAST_SCALE} cy={p.y * COAST_SCALE} rx={p.rx * COAST_SCALE} ry={p.ry * COAST_SCALE} fill={tide?.isLowTide ? '#a98a5c' : '#3a979b'} opacity="0.9" />
          ))}
          {!quest.gateUnsealed && (
            <line
              x1={LIGHTHOUSE_GATE_X * COAST_SCALE}
              y1={LIGHTHOUSE_GATE_Y * COAST_SCALE - 14}
              x2={LIGHTHOUSE_GATE_X * COAST_SCALE}
              y2={LIGHTHOUSE_GATE_Y * COAST_SCALE + 14}
              stroke="#ffc46a"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
        </>
      ) : isAct1Overworld ? (
        <>
          {ACT1_CLEARINGS.map((z) => (
            <circle
              key={z.id}
              cx={(z.x / WORLD_WIDTH) * MAP_W}
              cy={(z.y / WORLD_HEIGHT) * MAP_H}
              r={(z.radius / WORLD_WIDTH) * MAP_W}
              fill={CLEARING_FILL[z.id] ?? '#264231'}
              stroke={z.id === 'rattlesnake_den' ? '#d49b4b' : '#3a6148'}
              strokeWidth="0.9"
              opacity="0.9"
            />
          ))}
          <line x1={creekX} y1="0" x2={creekX} y2={MAP_H} stroke="#2d7491" strokeWidth="5.5" opacity="0.92" />
          {ACT1_BRIDGES.map((b, idx) => (
            <rect
              key={idx}
              x={(b.xMin / WORLD_WIDTH) * MAP_W}
              y={(b.yMin / WORLD_HEIGHT) * MAP_H}
              width={((b.xMax - b.xMin) / WORLD_WIDTH) * MAP_W}
              height={((b.yMax - b.yMin) / WORLD_HEIGHT) * MAP_H}
              fill="#8a5d36"
              rx="1.5"
            />
          ))}
          {!quest.gateUnsealed && (
            <line
              x1={gateX}
              y1={gateY - 12}
              x2={gateX}
              y2={gateY + 12}
              stroke="#ff7847"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
        </>
      ) : isAct2Overworld ? (
        <>
          {ACT2_CLEARINGS.map((z) => (
            <circle
              key={z.id}
              cx={(z.x / ACT2_WIDTH) * MAP_W}
              cy={(z.y / ACT2_HEIGHT) * MAP_H}
              r={(z.radius / ACT2_WIDTH) * MAP_W}
              fill={CLEARING_FILL[z.id] ?? '#1d3942'}
              stroke={z.id === 'belfry_approach' ? '#6ff5dd' : '#35606e'}
              strokeWidth="0.9"
              opacity="0.92"
            />
          ))}
          {ACT2_WATER_POOLS.map((p) => (
            <ellipse
              key={p.id}
              cx={(p.x / ACT2_WIDTH) * MAP_W}
              cy={(p.y / ACT2_HEIGHT) * MAP_H}
              rx={(p.rx / ACT2_WIDTH) * MAP_W}
              ry={(p.ry / ACT2_HEIGHT) * MAP_H}
              fill="#246e82"
              opacity="0.72"
            />
          ))}
          {!quest.gateUnsealed && (
            <line
              x1={belfryGateX}
              y1={belfryGateY - 14}
              x2={belfryGateX}
              y2={belfryGateY + 14}
              stroke="#6ff5dd"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
        </>
      ) : currentArea === 'player_cottage' ? (
        <HomePlan room={cottageRoom} housing={housing} mapW={mapW} mapH={mapH} />
      ) : (
        <rect
          x="10"
          y="10"
          width={MAP_W - 20}
          height={MAP_H - 20}
          rx="8"
          fill={
            currentArea === 'mossy_burrow' || currentArea === 'rootway_deep' || currentArea === 'mire_grotto' || currentArea === 'tangled_conservatory'
              ? '#1c332a'
              : currentArea === 'mill_cellar' || currentArea === 'keepers_cellar'
                ? '#3a301d'
              : currentArea === 'sunken_belfry'
                ? '#1b2c33'
                : currentArea === 'drowned_scriptorium' || currentArea === 'sunken_stacks'
                  ? '#211f36'
                  : '#2e2620'
          }
          stroke="#6b5c45"
          strokeWidth="1.5"
        />
      )}

      {isSecondFloor(currentArea) &&
        SECOND_FLOORS[currentArea].rooms!.walls.map((w, i) => (
          <rect key={`wall-${i}`} x={(w.x / mapW) * MAP_W} y={(w.y / mapH) * MAP_H} width={(w.w / mapW) * MAP_W} height={(w.h / mapH) * MAP_H} fill="#a58a63" />
        ))}

      {isBig &&
        nameSpots.map((z) => (
          <text key={`name-${z.name}`} x={z.x} y={z.y} className="hb-map-name">
            {z.name}
          </text>
        ))}

      {blips.map((b, i) => {
        const st = { fill: BLIP_STYLE[b.kind].fill, r: BLIP_STYLE[b.kind].r * dot };
        if (b.kind === 'quest') {
          const x = (b.x / mapW) * MAP_W;
          const y = (b.y / mapH) * MAP_H;
          // Somewhere in this ring, or exactly here
          return b.radius ? (
            <circle
              key={`quest-${i}`}
              cx={x}
              cy={y}
              r={(b.radius / mapW) * MAP_W}
              fill={st.fill}
              fillOpacity="0.2"
              stroke={st.fill}
              strokeWidth="1.4"
              strokeDasharray="3 2"
            />
          ) : (
            <path
              key={`quest-${i}`}
              d={`M${x} ${y - st.r} L${x + st.r} ${y} L${x} ${y + st.r} L${x - st.r} ${y} Z`}
              fill={st.fill}
              stroke="#120d0a"
              strokeWidth="1.2"
            />
          );
        }
        return (
          <circle
            key={`${b.kind}-${i}`}
            cx={(b.x / mapW) * MAP_W}
            cy={(b.y / mapH) * MAP_H}
            r={st.r}
            fill={st.fill}
            stroke={b.kind === 'hero' || b.kind === 'actboss' || b.kind === 'portal' ? '#120d0a' : 'none'}
            strokeWidth={b.kind === 'hero' || b.kind === 'actboss' || b.kind === 'portal' ? 1.2 * dot : 0}
          />
        );
      })}
      {pin && (
        <g className="hb-map-pin" transform={`translate(${(pin.x / mapW) * MAP_W} ${(pin.y / mapH) * MAP_H}) scale(${dot})`}>
          <path d="M0 0 L-4 -8 A5 5 0 1 1 4 -8 Z" fill="#ff6fa8" stroke="#120d0a" strokeWidth="1.2" />
          <circle cx="0" cy="-10.5" r="1.9" fill="#fff" />
        </g>
      )}
    </svg>
  );
}
