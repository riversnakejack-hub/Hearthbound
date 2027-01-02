import { ACT2_CLEARINGS, ACT2_HEIGHT, ACT2_WATER_POOLS, ACT2_WIDTH, BELFRY_GATE_X, BELFRY_GATE_Y } from '../sim/act2World';
import { getEastShore, getNorthShore, getSouthShore, getWestShore, GULL_ROCK, isSandbarDry, SANDBAR } from '../sim/act3Shore';
import { ACT3_CLEARINGS, ACT3_HEIGHT, ACT3_TIDE_POOLS, ACT3_WIDTH, LIGHTHOUSE_GATE_X, LIGHTHOUSE_GATE_Y } from '../sim/act3World';
import { ACT_HOMES } from '../sim/actHomes';
import { GARDEN_PLOT_SPOTS, HOME_ROOMS } from '../data/housing';
import { VISITOR_POS } from '../data/visitors';
import { getPlotProgress } from '../sim/housing';
import { ACT1_BRIDGES, ACT1_CLEARINGS, CREEK_CENTER_X, SERPENT_GATE_X, SERPENT_GATE_Y, WORLD_HEIGHT, WORLD_WIDTH } from '../sim/world';
import type { ActId, Act1QuestState, AreaId, HeroHudSnapshot, HomeRoomId, HousingState, MinimapBlip } from '../sim/types';
import { isSecondFloor, SECOND_FLOORS } from '../sim/secondFloors';
import type { QuestTrack } from './storyQuestTrack';

interface MinimapProps {
  actNumber: ActId;
  currentArea: AreaId;
  areaWidth: number;
  areaHeight: number;
  subZoneName: string;
  blips: readonly MinimapBlip[];
  cottageRoom?: HomeRoomId;
  housing?: HousingState;
  runProgress: { slain: number; total: number; marcusAlive: boolean; cleared: boolean };
  quest: Act1QuestState;
  storyQuest: QuestTrack;
  onOpenQuests: () => void;
  shrineActive: { wave: number; totalWaves: number } | null;
  onHearthstone: () => void;
  /** Opens the travel list. */
  onTeleportWaystone: () => void;
  /** Some waystone besides the hub is lit. */
  canTravel: boolean;
  onNewRun: () => void;
  tide: HeroHudSnapshot['tideState'];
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

const BLIP_STYLE: Record<MinimapBlip['kind'], { fill: string; r: number }> = {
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

export function Minimap({
  actNumber,
  currentArea,
  areaWidth,
  areaHeight,
  subZoneName,
  blips,
  cottageRoom = 'main',
  housing,
  runProgress,
  quest,
  storyQuest,
  onOpenQuests,
  shrineActive,
  onHearthstone,
  onTeleportWaystone,
  canTravel,
  onNewRun,
  tide,
}: MinimapProps) {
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

  const zoneMatch = /^(.*?)\s*\(([^)]+)\)$/.exec(subZoneName);
  const zoneTitle = zoneMatch ? zoneMatch[1] : subZoneName;
  const zoneTag = zoneMatch ? zoneMatch[2] : null;
  const shortTag = zoneTag === 'Safe Hub' ? 'Safe' : zoneTag;

  return (
    <div className="hb-minimap-wrap">
      <div className="hb-minimap-box" aria-label={`Act ${actNumber} Minimap`}>
        <div className="hb-minimap-head">
          <span className="hb-minimap-zone" title={subZoneName}>
            {zoneTitle}
            {shortTag && <em className="hb-minimap-tag">{shortTag}</em>}
          </span>
          <div className="hb-minimap-btns">
            {canTravel && (
              <button
                type="button"
                className="hb-hearth-btn"
                onClick={onTeleportWaystone}
                title="Open the travel list (waystones you have lit)"
                aria-label="Open the travel list"
              >
                ✦
              </button>
            )}
            <button
              type="button"
              className="hb-hearth-btn"
              onClick={onHearthstone}
              title={`Hearthstone back to ${ACT_HOMES[actNumber].name} (H)`}
            >
              🔥 <kbd>H</kbd>
            </button>
          </div>
        </div>

        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="hb-minimap-svg">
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
            <>
              {/* Live Cottage Floorplan: active room, garden courtyard, beds & visitor */}
              {(() => {
                const rm = HOME_ROOMS[cottageRoom];
                const rx = (rm.xMin / mapW) * MAP_W;
                const ry = (rm.yMin / mapH) * MAP_H;
                const rw = ((rm.xMax - rm.xMin) / mapW) * MAP_W;
                const rh = ((rm.yMax - rm.yMin) / mapH) * MAP_H;
                return (
                  <g>
                    <rect x={rx} y={ry} width={rw} height={rh} rx="4" fill="#3a2a1e" stroke="#d9a84e" strokeWidth="1.4" />
                    <line x1={rx} y1={ry} x2={rx + rw} y2={ry} stroke="#7d593c" strokeWidth="2.5" />
                    {cottageRoom === 'main' && (
                      <>
                        <rect
                          x={(1105 / mapW) * MAP_W}
                          y={(165 / mapH) * MAP_H}
                          width={(360 / mapW) * MAP_W}
                          height={(505 / mapH) * MAP_H}
                          rx="4"
                          fill="#25442b"
                          stroke="#8f6b47"
                          strokeWidth="1.2"
                        />
                        {GARDEN_PLOT_SPOTS.map((spot) => {
                          const plot = housing?.plots[spot.index];
                          const ready = Boolean(plot?.seedId && getPlotProgress(plot).ready);
                          const growing = Boolean(plot?.seedId && !ready);
                          return (
                            <circle
                              key={`plot-${spot.index}`}
                              cx={(spot.x / mapW) * MAP_W}
                              cy={(spot.y / mapH) * MAP_H}
                              r={ready ? 3.5 : 2.5}
                              fill={ready ? '#8df5a6' : growing ? '#d9b55c' : '#5e4633'}
                              stroke="#17100c"
                              strokeWidth="0.8"
                            />
                          );
                        })}
                        {housing?.visitor && (
                          <circle
                            cx={(VISITOR_POS.x / mapW) * MAP_W}
                            cy={(VISITOR_POS.y / mapH) * MAP_H}
                            r="3.8"
                            fill="#ffe27a"
                            stroke="#17100c"
                            strokeWidth="1"
                          />
                        )}
                      </>
                    )}
                  </g>
                );
              })()}
            </>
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

          {blips.map((b, i) => {
            const st = BLIP_STYLE[b.kind];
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
              ) : currentArea === 'player_cottage' ? (
            <>
              {/* Live Cottage Floorplan: active room, garden courtyard, beds & visitor */}
              {(() => {
                const rm = HOME_ROOMS[cottageRoom];
                const rx = (rm.xMin / mapW) * MAP_W;
                const ry = (rm.yMin / mapH) * MAP_H;
                const rw = ((rm.xMax - rm.xMin) / mapW) * MAP_W;
                const rh = ((rm.yMax - rm.yMin) / mapH) * MAP_H;
                return (
                  <g>
                    <rect x={rx} y={ry} width={rw} height={rh} rx="4" fill="#3a2a1e" stroke="#d9a84e" strokeWidth="1.4" />
                    <line x1={rx} y1={ry} x2={rx + rw} y2={ry} stroke="#7d593c" strokeWidth="2.5" />
                    {cottageRoom === 'main' && (
                      <>
                        <rect
                          x={(1105 / mapW) * MAP_W}
                          y={(165 / mapH) * MAP_H}
                          width={(360 / mapW) * MAP_W}
                          height={(505 / mapH) * MAP_H}
                          rx="4"
                          fill="#25442b"
                          stroke="#8f6b47"
                          strokeWidth="1.2"
                        />
                        {GARDEN_PLOT_SPOTS.map((spot) => {
                          const plot = housing?.plots[spot.index];
                          const ready = Boolean(plot?.seedId && getPlotProgress(plot).ready);
                          const growing = Boolean(plot?.seedId && !ready);
                          return (
                            <circle
                              key={`plot-${spot.index}`}
                              cx={(spot.x / mapW) * MAP_W}
                              cy={(spot.y / mapH) * MAP_H}
                              r={ready ? 3.5 : 2.5}
                              fill={ready ? '#8df5a6' : growing ? '#d9b55c' : '#5e4633'}
                              stroke="#17100c"
                              strokeWidth="0.8"
                            />
                          );
                        })}
                        {housing?.visitor && (
                          <circle
                            cx={(VISITOR_POS.x / mapW) * MAP_W}
                            cy={(VISITOR_POS.y / mapH) * MAP_H}
                            r="3.8"
                            fill="#ffe27a"
                            stroke="#17100c"
                            strokeWidth="1"
                          />
                        )}
                      </>
                    )}
                  </g>
                );
              })()}
            </>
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
                strokeWidth={b.kind === 'hero' || b.kind === 'actboss' || b.kind === 'portal' ? 1.2 : 0}
              />
            );
          })}
        </svg>

        {tide && (
          <div className="hb-tide" role="img" aria-label={`${tide.label}, ${Math.ceil(tide.secondsToChange)} seconds`}>
            <span>{tide.phase === 'low' ? '🐚 Low tide' : tide.phase === 'high' ? '🌊 High tide' : tide.phase === 'rising' ? '↑ Tide coming in' : '↓ Tide going out'}</span>
            <span className="hb-tide-bar" aria-hidden="true">
              <i style={{ width: `${Math.round(tide.level * 100)}%` }} />
            </span>
            <span>{Math.ceil(tide.secondsToChange)}s</span>
          </div>
        )}

        <div className="hb-minimap-runbar">
          <span className={runProgress.cleared ? 'is-cleared' : ''}>
            {runProgress.cleared ? `★ Act ${actNumber} Cleared!` : `Act ${actNumber}: ${runProgress.slain} / ${runProgress.total}`}
          </span>
          <button
            type="button"
            className={`hb-hearth-btn ${runProgress.cleared ? 'hb-claim-btn' : ''}`}
            onClick={onNewRun}
            title={`Start a fresh Act ${actNumber} Expedition (restores its overworld & dungeons; the other acts keep their progress)`}
          >
            ↻ New Run
          </button>
        </div>
      </div>

      <div className={`hb-quest-pill ${quest.step === 4 ? 'is-done' : ''}`}>
        <div className="hb-quest-title">
          <span>📜 {quest.title}</span>
          {shrineActive && (
            <span className="hb-shrine-tag">
              🔥 Wave {shrineActive.wave}/{shrineActive.totalWaves}
            </span>
          )}
        </div>
        <div className="hb-quest-obj">{quest.objective}</div>
      </div>

      <button type="button" className={`hb-quest-pill hb-story-pill ${storyQuest.calling ? 'is-calling' : ''}`} onClick={onOpenQuests}>
        <span className="hb-quest-title">
          <span>📖 {storyQuest.title}</span>
          <kbd>J</kbd>
        </span>
        <span className="hb-quest-obj">{storyQuest.line}</span>
      </button>
    </div>
  );
}
