import { useState } from 'react';
import { MAX_SCROLLS, SCROLL_DUNGEON_MAP, SCROLL_DUNGEONS, SCROLL_RULE_MAP } from '../data/mapScrolls';
import { describeScrollReward, type MapScrollState } from '../sim/mapScrolls';
import { getKettleFloorScaling, getUnlockedKettleCheckpoints } from '../sim/deepKettle';

interface KettleModalProps {
  bestFloor: number;
  totalFloorsCleared: number;
  onStartFloor: (floor: number) => void;
  scrolls: MapScrollState;
  onOpenScroll: (id: number) => void;
  onDropScroll: (id: number) => void;
  onClose: () => void;
}

/** Cozy checkpoint chooser shown when descending into The Deep Kettle once Floor 5+ is unlocked. */
export function KettleModal({ bestFloor, totalFloorsCleared, onStartFloor, scrolls, onOpenScroll, onDropScroll, onClose }: KettleModalProps) {
  const checkpoints = getUnlockedKettleCheckpoints(bestFloor);
  const [asked, setAsked] = useState<number | null>(null);

  return (
    <div className="hb-modal-backdrop" role="dialog" aria-modal="true" aria-label="The Deep Kettle Checkpoints" onClick={onClose}>
      <div className="hb-kettle-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hb-drawer-head">
          <div>
            <h2>🪜 The Deep Kettle</h2>
            <p className="hb-drawer-sub">
              Personal Best: Floor {bestFloor} · {totalFloorsCleared} total floors cleared
            </p>
          </div>
          <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Deep Kettle Menu">
            ✕
          </button>
        </div>

        <p className="hb-kettle-modal-copy">
          Choose your starting depth. Every fifth floor has a boss, a sure 🎗️ Keepsake and better odds for an Epic. Every second floor, and after every boss, the Kettle offers you a sip: one of three, for this dive only.
        </p>

        <div className="hb-kettle-checkpoint-grid">
          {checkpoints.map((floor) => {
            const sc = getKettleFloorScaling(floor);
            return (
              <button key={floor} type="button" className="hb-kettle-cp-btn" onClick={() => onStartFloor(floor)}>
                <strong>{floor === 1 ? '🪜 Floor 1 (Fresh Delve)' : `🔥 Checkpoint · Floor ${floor}`}</strong>
                <span>
                  +{Math.round(sc.magicFindBonus * 100)}% Magic Find · +{sc.dustReward} Dust · +{sc.brassReward} Brass
                  {sc.grantsKeepsake ? ' · ☠ Boss + 🎗️' : ''}
                </span>
              </button>
            );
          })}
        </div>

        {scrolls.seq > 0 && (
          <section className="hb-scrolls" aria-label="Map scrolls">
            <h3>
              🧭 Map scrolls ({scrolls.held.length}/{MAX_SCROLLS})
            </h3>
            <p className="hb-kettle-modal-copy">
              Hold one over the steam, and a dungeon you know opens upside down, with a rule of its own. Beat its boss to finish the scroll. If you fall or leave, you keep it.
            </p>
            {scrolls.held.length === 0 && <p className="hb-kettle-modal-copy">None left. Bosses carry them now and then.</p>}
            {scrolls.held.map((s) => (
              <div key={s.id} className="hb-scroll-row">
                <div>
                  <strong>{SCROLL_DUNGEON_MAP[s.dungeon].name}</strong>
                  {!scrolls.inked.includes(s.dungeon) && <em> new on your map</em>}
                  {s.rules.map((r) => (
                    <span key={r}>
                      {SCROLL_RULE_MAP[r].icon} <b>{SCROLL_RULE_MAP[r].name}:</b> {SCROLL_RULE_MAP[r].text}
                    </span>
                  ))}
                  <span className="hb-scroll-pay">{describeScrollReward(s)}</span>
                </div>
                <div className="hb-scroll-btns">
                  <button type="button" className="hb-mini-btn hb-claim-btn" onClick={() => onOpenScroll(s.id)}>
                    Open
                  </button>
                  <button
                    type="button"
                    className="hb-mini-btn"
                    aria-label={`Throw away the scroll to ${SCROLL_DUNGEON_MAP[s.dungeon].name}`}
                    onClick={() => (asked === s.id ? onDropScroll(s.id) : setAsked(s.id))}
                  >
                    {asked === s.id ? 'Sure?' : 'Throw away'}
                  </button>
                </div>
              </div>
            ))}
            <p className="hb-scroll-map">
              Finished by scroll: {scrolls.inked.length} of {SCROLL_DUNGEONS.length}
            </p>
          </section>
        )}

        <div className="hb-kettle-milestones">
          <div className={bestFloor >= 5 ? 'is-done' : ''}>
            {bestFloor >= 5 ? '✓' : '○'} Floor 5: <strong>Kettle Delver</strong> title &amp; <em>Soot-Forged Kettle Crown</em> look
          </div>
          <div className={bestFloor >= 10 ? 'is-done' : ''}>
            {bestFloor >= 10 ? '✓' : '○'} Floor 10: <strong>Abyssal Brewer</strong> title &amp; <em>Abyssal Boilerplate Mantle</em> look
          </div>
        </div>
      </div>
    </div>
  );
}
