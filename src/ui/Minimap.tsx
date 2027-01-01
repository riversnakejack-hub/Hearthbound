import { ACT2_CLEARINGS, ACT2_HEIGHT, ACT2_WATER_POOLS, ACT2_WIDTH, BELFRY_GATE_X, BELFRY_GATE_Y } from '../sim/act2World';
import { ACT1_BRIDGES, ACT1_CLEARINGS, CREEK_CENTER_X, SERPENT_GATE_X, SERPENT_GATE_Y, WORLD_HEIGHT, WORLD_WIDTH } from '../sim/world';
import type { ActId, Act1QuestState, AreaId, MinimapBlip } from '../sim/types';

interface MinimapProps {
  actNumber: ActId;
  currentArea: AreaId;
  areaWidth: number;
  areaHeight: number;
  subZoneName: string;
  blips: readonly MinimapBlip[];
  runProgress: { slain: number; total: number; marcusAlive: boolean; cleared: boolean };
  quest: Act1QuestState;
  shrineActive: { wave: number; totalWaves: number } | null;
  onHearthstone: () => void;
  onTeleportWaystone: () => void;
  onNewRun: () => void;
}

const MAP_W = 204;
const MAP_H = 132;

const BLIP_STYLE: Record<MinimapBlip['kind'], { fill: string; r: number }> = {
  campfire: { fill: '#ffad42', r: 4.2 },
  waystone: { fill: '#6ff5dd', r: 3.6 },
  shrine: { fill: '#ff9642', r: 3.6 },
  portal: { fill: '#99f7c8', r: 4.2 },
  hero: { fill: '#ffffff', r: 4 },
  mob: { fill: '#e0665c', r: 2.1 },
  miniboss: { fill: '#f7c96d', r: 3.8 },
  actboss: { fill: '#ff5252', r: 4.8 },
  loot: { fill: '#c97dff', r: 2.8 },
  herb: { fill: '#6ef096', r: 1.9 },
  chest: { fill: '#ffd966', r: 2.9 },
};

export function Minimap({
  actNumber,
  currentArea,
  areaWidth,
  areaHeight,
  subZoneName,
  blips,
  runProgress,
  quest,
  shrineActive,
  onHearthstone,
  onTeleportWaystone,
  onNewRun,
}: MinimapProps) {
  const isAct1Overworld = currentArea === 'overworld';
  const isAct2Overworld = currentArea === 'act2_overworld';
  const mapW = isAct1Overworld ? WORLD_WIDTH : isAct2Overworld ? ACT2_WIDTH : areaWidth;
  const mapH = isAct1Overworld ? WORLD_HEIGHT : isAct2Overworld ? ACT2_HEIGHT : areaHeight;
  const creekX = (CREEK_CENTER_X / WORLD_WIDTH) * MAP_W;
  const gateX = (SERPENT_GATE_X / WORLD_WIDTH) * MAP_W;
  const gateY = (SERPENT_GATE_Y / WORLD_HEIGHT) * MAP_H;
  const belfryGateX = (BELFRY_GATE_X / ACT2_WIDTH) * MAP_W;
  const belfryGateY = (BELFRY_GATE_Y / ACT2_HEIGHT) * MAP_H;

  return (
    <div className="hb-minimap-wrap">
      <div className="hb-minimap-box" aria-label={`Act ${actNumber} Minimap`}>
        <div className="hb-minimap-head">
          <span className="hb-minimap-zone">{subZoneName}</span>
          <div className="hb-minimap-btns">
            {quest.waystoneLit && (
              <button
                type="button"
                className="hb-hearth-btn"
                onClick={onTeleportWaystone}
                title={actNumber === 2 ? 'Fast-travel to Drowned Causeway Waystone' : 'Fast-travel to Outskirts Waystone'}
              >
                ✦
              </button>
            )}
            <button
              type="button"
              className="hb-hearth-btn"
              onClick={onHearthstone}
              title={actNumber === 2 ? 'Hearthstone back to The Dry Pier (H)' : 'Hearthstone back to Campfire Sanctuary (H)'}
            >
              🔥 <kbd>H</kbd>
            </button>
          </div>
        </div>

        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="hb-minimap-svg">
          <rect x="0" y="0" width={MAP_W} height={MAP_H} rx="6" fill={isAct1Overworld ? '#121d18' : isAct2Overworld ? '#0f2026' : '#181513'} />
          {isAct1Overworld ? (
            <>
              {ACT1_CLEARINGS.map((z) => (
                <circle
                  key={z.id}
                  cx={(z.x / WORLD_WIDTH) * MAP_W}
                  cy={(z.y / WORLD_HEIGHT) * MAP_H}
                  r={(z.radius / WORLD_WIDTH) * MAP_W}
                  fill={z.id === 'rattlesnake_den' ? '#433e2b' : '#264231'}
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
                  fill={z.id === 'belfry_approach' ? '#2c3c45' : '#1d3942'}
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
          ) : (
            <rect
              x="10"
              y="10"
              width={MAP_W - 20}
              height={MAP_H - 20}
              rx="8"
              fill={
                currentArea === 'mossy_burrow' || currentArea === 'mire_grotto'
                  ? '#1c332a'
                  : currentArea === 'sunken_belfry'
                    ? '#1b2c33'
                    : currentArea === 'drowned_scriptorium'
                      ? '#211f36'
                      : '#2e2620'
              }
              stroke="#6b5c45"
              strokeWidth="1.5"
            />
          )}

          {blips.map((b, i) => {
            const st = BLIP_STYLE[b.kind];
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

        <div className="hb-minimap-runbar">
          <span className={runProgress.cleared ? 'is-cleared' : ''}>
            {runProgress.cleared ? `★ Act ${actNumber} Cleared!` : `Act ${actNumber}: ${runProgress.slain} / ${runProgress.total}`}
          </span>
          <button
            type="button"
            className={`hb-hearth-btn ${runProgress.cleared ? 'hb-claim-btn' : ''}`}
            onClick={onNewRun}
            title={`Start a fresh Act ${actNumber} Expedition (restores overworld & all dungeons)`}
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
    </div>
  );
}
