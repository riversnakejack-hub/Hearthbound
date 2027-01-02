import { CLASSES } from '../data/classes';
import {
  BOSS_RUSH_ROSTER,
  formatRushTime,
  getBossRushBest,
  type BossRushBests,
  type BossRushMode,
  type BossRushStage,
} from '../sim/bossRush';
import { WORLD_TIERS } from '../sim/difficulty';
import type { ClassId, WorldTier } from '../sim/types';

export interface BossRushModalProps {
  classId: ClassId;
  worldTier: WorldTier;
  act1Completed: boolean;
  act2Completed: boolean;
  act3Completed: boolean;
  bests: BossRushBests;
  onStartMode: (mode: BossRushMode) => void;
  onClose: () => void;
}

interface GauntletCardSpec {
  mode: BossRushMode;
  icon: string;
  title: string;
  subtitle: string;
  unlocked: boolean;
  lockHint: string;
  buttonLabel: string;
  roster: readonly BossRushStage[];
}

/** Cozy Boss Rush Gauntlet chooser matching KettleModal's Hearthbound styling. */
export function BossRushModal({
  classId,
  worldTier,
  act1Completed,
  act2Completed,
  act3Completed,
  bests,
  onStartMode,
  onClose,
}: BossRushModalProps) {
  const classDef = CLASSES[classId];
  const tierDef = WORLD_TIERS[worldTier];

  const cards: readonly GauntletCardSpec[] = [
    {
      mode: 'act1',
      icon: '⚔️',
      title: 'Act 1 Boss Gauntlet',
      subtitle: '5 Bosses · Whispering Woods to Serpent Gate',
      unlocked: act1Completed,
      lockHint: 'Defeat Marcus De Rattlesnake in Act 1 to unlock',
      buttonLabel: 'Start Act 1 Gauntlet',
      roster: BOSS_RUSH_ROSTER.act1,
    },
    {
      mode: 'grand',
      icon: '👑',
      title: 'Grand Boss Gauntlet',
      subtitle: '10 Bosses · Acts 1 & 2 Back-to-Back',
      unlocked: act2Completed,
      lockHint: 'Defeat Bellkeeper Sentinel in Act 2 to unlock',
      buttonLabel: 'Start Grand Gauntlet',
      roster: BOSS_RUSH_ROSTER.grand,
    },
    {
      mode: 'coast',
      icon: '🗼',
      title: 'Tidecoast Gauntlet',
      subtitle: '4 Bosses · Grotto to Great Lighthouse',
      unlocked: act3Completed,
      lockHint: 'Defeat Old Barnacle King in Act 3 to unlock',
      buttonLabel: 'Start Tidecoast Gauntlet',
      roster: BOSS_RUSH_ROSTER.coast,
    },
  ];

  return (
    <div
      className="hb-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Boss Rush Gauntlet"
      onClick={onClose}
    >
      <div
        className="hb-kettle-modal"
        style={{ width: 'min(540px, 100%)', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hb-drawer-head">
          <div>
            <h2>🏆 Boss Rush Gauntlet</h2>
            <p className="hb-drawer-sub">
              1 Hearth Flask · +1 charge every 3 bosses · Best Time saved per Class &amp; Tier
            </p>
          </div>
          <button
            type="button"
            className="hb-close-btn"
            onClick={onClose}
            aria-label="Close Boss Rush Gauntlet"
          >
            ✕
          </button>
        </div>

        <p className="hb-kettle-modal-copy" style={{ marginBottom: 14 }}>
          Active Record Bracket:{' '}
          <strong style={{ color: '#ffe299' }}>{classDef.name}</strong> ·{' '}
          <strong style={{ color: '#9ef7e8' }}>{tierDef.badge}</strong>
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {cards.map((card) => {
            const bestSec = getBossRushBest(bests, card.mode, classId, worldTier);
            return (
              <section
                key={card.mode}
                style={{
                  borderRadius: 11,
                  padding: '13px 14px',
                  border: card.unlocked
                    ? '1.5px solid rgba(255, 213, 107, 0.55)'
                    : '1.5px solid rgba(180, 160, 130, 0.24)',
                  background: card.unlocked
                    ? 'linear-gradient(135deg, rgba(46, 33, 21, 0.94), rgba(24, 18, 14, 0.95))'
                    : 'linear-gradient(135deg, rgba(30, 24, 20, 0.8), rgba(18, 15, 13, 0.86))',
                  opacity: card.unlocked ? 1 : 0.78,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: 'Georgia, serif',
                        fontSize: '0.96rem',
                        fontWeight: 700,
                        color: card.unlocked ? '#ffe299' : '#bfb29c',
                      }}
                    >
                      {card.unlocked ? card.icon : '🔒'} {card.title}
                    </div>
                    <div
                      style={{
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                        fontSize: '0.74rem',
                        color: '#cbb996',
                        marginTop: 2,
                      }}
                    >
                      {card.subtitle}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '4px 9px',
                      borderRadius: 7,
                      border: bestSec !== null
                        ? '1px solid rgba(141, 245, 166, 0.48)'
                        : '1px solid rgba(217, 168, 78, 0.28)',
                      background: 'rgba(12, 10, 8, 0.55)',
                      fontFamily: 'system-ui, -apple-system, sans-serif',
                      fontSize: '0.74rem',
                      color: bestSec !== null ? '#8df5a6' : '#b7a88e',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {bestSec !== null ? `⏱ Best: ${formatRushTime(bestSec)}` : 'No record yet'}
                  </div>
                </div>

                <div
                  aria-label={`${card.title} boss roster`}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 5,
                  }}
                >
                  {card.roster.map((stage, idx) => {
                    const isActBoss = stage.tier === 'actboss';
                    return (
                      <span
                        key={stage.id}
                        style={{
                          fontFamily: 'system-ui, -apple-system, sans-serif',
                          fontSize: '0.7rem',
                          lineHeight: 1.25,
                          padding: '3px 7px',
                          borderRadius: 6,
                          background: isActBoss
                            ? 'rgba(120, 62, 24, 0.48)'
                            : 'rgba(18, 14, 11, 0.65)',
                          border: isActBoss
                            ? '1px solid rgba(255, 200, 87, 0.55)'
                            : '1px solid rgba(217, 168, 78, 0.22)',
                          color: isActBoss ? '#ffe49e' : '#d8cbb3',
                        }}
                      >
                        {idx + 1}. {stage.name}
                      </span>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    marginTop: 2,
                  }}
                >
                  {card.unlocked ? (
                    <button
                      type="button"
                      className="hb-kettle-cp-btn"
                      style={{
                        width: '100%',
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: '9px 14px',
                        fontWeight: 700,
                      }}
                      onClick={() => onStartMode(card.mode)}
                    >
                      <strong>{card.buttonLabel}</strong>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: 9,
                        border: '1px solid rgba(180, 160, 130, 0.22)',
                        background: 'rgba(20, 16, 13, 0.72)',
                        color: '#9c8f7a',
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                        fontSize: '0.76rem',
                        cursor: 'not-allowed',
                      }}
                    >
                      🔒 {card.lockHint}
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
