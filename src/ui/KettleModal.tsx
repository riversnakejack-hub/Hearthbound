import { getKettleFloorScaling, getUnlockedKettleCheckpoints } from '../sim/deepKettle';

interface KettleModalProps {
  bestFloor: number;
  totalFloorsCleared: number;
  onStartFloor: (floor: number) => void;
  onClose: () => void;
}

/** Cozy checkpoint chooser shown when descending into The Deep Kettle once Floor 5+ is unlocked. */
export function KettleModal({ bestFloor, totalFloorsCleared, onStartFloor, onClose }: KettleModalProps) {
  const checkpoints = getUnlockedKettleCheckpoints(bestFloor);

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
                  +{Math.round(sc.magicFindBonus * 100)}% MF · +{sc.dustReward} Dust · +{sc.brassReward} Brass
                  {sc.grantsKeepsake ? ' · ☠ Boss + 🎗️' : ''}
                </span>
              </button>
            );
          })}
        </div>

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
