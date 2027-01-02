import { ACT_HOMES } from '../sim/actHomes';
import type { ActId } from '../sim/types';
import { MapDrawing, type MapDrawingProps } from './MapDrawing';
import type { QuestTrack } from './storyQuestTrack';

interface MinimapProps extends Omit<MapDrawingProps, 'isBig' | 'onPick'> {
  actNumber: ActId;
  subZoneName: string;
  runProgress: { slain: number; total: number; marcusAlive: boolean; cleared: boolean };
  storyQuest: QuestTrack;
  onOpenQuests: () => void;
  shrineActive: { wave: number; totalWaves: number } | null;
  onHearthstone: () => void;
  /** Opens the travel list. */
  onTeleportWaystone: () => void;
  /** Some waystone besides the hub is lit. */
  canTravel: boolean;
  onNewRun: () => void;
  onOpenMap: () => void;
}

export function Minimap({
  actNumber,
  currentArea,
  areaWidth,
  areaHeight,
  subZoneName,
  blips,
  cottageRoom,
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
  pin,
  onOpenMap,
}: MinimapProps) {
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

        <button type="button" className="hb-minimap-open" onClick={onOpenMap} title="Open the big map (L)" aria-label="Open the big map">
          <MapDrawing {...{ currentArea, areaWidth, areaHeight, blips, cottageRoom, housing, quest, tide, pin }} />
        </button>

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

      {/* At home the wall behind them is worth more: there are doors in it */}
      {currentArea !== 'player_cottage' && (
        <>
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
              <span>{storyQuest.icon ?? '📖 '}{storyQuest.title}</span>
              <kbd>J</kbd>
            </span>
            <span className="hb-quest-obj">{storyQuest.line}</span>
          </button>
        </>
      )}
    </div>
  );
}
