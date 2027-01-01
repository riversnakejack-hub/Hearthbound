import { WORLD_TIERS } from '../sim/difficulty';
import { CAMPFIRE_TEAS } from '../sim/world';
import type { ClassId, HeroHudSnapshot, TeaId, WorldTier } from '../sim/types';
import { Minimap } from './Minimap';

export type ActiveDrawer = 'character' | 'talents' | 'acts' | 'camp' | 'rowan' | 'stash' | 'orin' | 'sound' | null;

interface UnitFramesProps {
  hud: HeroHudSnapshot;
  muted: boolean;
  activeDrawer: ActiveDrawer;
  onPause: () => void;
  onToggleDrawer: (drawer: Exclude<ActiveDrawer, null>) => void;
  onBrewTea: (teaId: TeaId) => void;
  onSwitchClass: (classId: ClassId) => void;
  onSetWorldTier: (tier: WorldTier) => void;
  onResetDpsMeter: () => void;
  onHearthstone: () => void;
  onTeleportWaystone: () => void;
  onNewRun: () => void;
}

const TEA_ORDER: readonly TeaId[] = ['pine_classic', 'misty_mint', 'spiced_cider', 'starlight_chamomile'];

export function UnitFrames({
  hud,
  muted,
  activeDrawer,
  onPause,
  onToggleDrawer,
  onBrewTea,
  onSwitchClass,
  onSetWorldTier,
  onResetDpsMeter,
  onHearthstone,
  onTeleportWaystone,
  onNewRun,
}: UnitFramesProps) {
  const hpPct = Math.round((hud.hp / hud.maxHp) * 100);
  const xpPct = Math.round((hud.xp / hud.xpToNext) * 100);

  return (
    <>
      <header className="hb-top-hud">
        <div className="hb-left-stack">
          <div className="hb-frame hb-player-frame">
            <div className="hb-frame-head">
              <span className="hb-level-badge">{hud.level}</span>
              <span className="hb-unit-name">{hud.name}</span>
              <div className="hb-class-toggle" role="group" aria-label="Switch Class">
                <button
                  type="button"
                  className={hud.classId === 'hearth_warden' ? 'is-active' : ''}
                  onClick={() => onSwitchClass('hearth_warden')}
                  title="Hearth Warden — Spellblade (Melee + Ranged + Starlight Lance)"
                >
                  ⚔️
                </button>
                <button
                  type="button"
                  className={hud.classId === 'ember_pyromancer' ? 'is-active' : ''}
                  onClick={() => onSwitchClass('ember_pyromancer')}
                  title="Ember Pyromancer — 5-Spell Ranged Mage (Phoenix Mortar!)"
                >
                  🔥
                </button>
                <button
                  type="button"
                  className={hud.classId === 'ironbark_knight' ? 'is-active' : ''}
                  onClick={() => onSwitchClass('ironbark_knight')}
                  title="Ironbark Knight — Briar Bruiser (Shield Bash + Bastion Slam!)"
                >
                  🛡️
                </button>
              </div>
            </div>
            <div className="hb-bar hb-bar-hp" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              <div className="hb-bar-fill" style={{ width: `${hpPct}%` }} />
              <span className="hb-bar-text">
                {hud.hp} / {hud.maxHp}
              </span>
            </div>
            <div className="hb-bar hb-bar-xp" aria-label={`Experience ${hud.xp} of ${hud.xpToNext}`}>
              <div className="hb-bar-fill" style={{ width: `${xpPct}%` }} />
              <span className="hb-bar-text">
                XP {hud.xp} / {hud.xpToNext}
              </span>
            </div>
            <div className="hb-sub-badges">
              <span className="hb-pill-badge" title="Lantern Glow increases Magic Find & XP as you clear camps">
                🏮 Glow ×{hud.lanternGlowStacks} (+{hud.magicFindPct}% MF)
              </span>
              <span className="hb-pill-badge">✨ {hud.hearthDust} Dust</span>
              {(hud.actNumber === 2 || hud.sunkenBrass > 0) && (
                <span className="hb-pill-badge hb-brass-badge" title="Sunken Brass Shards — used at Tinker-Smith Orin (O) for +0→+5 Hearth-Forging">
                  ⚙️ {hud.sunkenBrass} Brass
                </span>
              )}
            </div>
          </div>

          <div className="hb-frame hb-tea-bar" role="group" aria-label="Campfire Tea Run Moods">
            <span className="hb-tea-title">Kettle:</span>
            {TEA_ORDER.map((teaId) => {
              const tea = CAMPFIRE_TEAS[teaId];
              return (
                <button
                  key={teaId}
                  type="button"
                  className={`hb-tea-btn ${hud.activeTea === teaId ? 'is-active' : ''}`}
                  onClick={() => onBrewTea(teaId)}
                  title={`${tea.name} — ${tea.effectSummary}`}
                >
                  <span>{tea.icon}</span>
                </button>
              );
            })}
            <span className="hb-tea-active-label">{CAMPFIRE_TEAS[hud.activeTea].name}</span>
          </div>

          <div className="hb-frame hb-tier-strip" role="group" aria-label="World Tier Difficulty">
            <span className="hb-tea-title">Tier:</span>
            {(['cozy', 'adventurer', 'heroic'] as WorldTier[]).map((t) => (
              <button
                key={t}
                type="button"
                className={`hb-tier-pill-btn ${hud.worldTier === t ? 'is-active' : ''}`}
                onClick={() => onSetWorldTier(t)}
                title={WORLD_TIERS[t].description}
              >
                {WORLD_TIERS[t].badge}
              </button>
            ))}
          </div>

          {hud.dpsMeter && (
            <div className="hb-frame hb-dps-meter" aria-label="Live DPS Meter">
              <div className="hb-dps-main">
                <span className="hb-dps-label">🎯 DPS</span>
                <strong className="hb-dps-val">{hud.dpsMeter.dps}</strong>
                <span className="hb-dps-sub">
                  Peak {hud.dpsMeter.peakHit} · Total {hud.dpsMeter.totalDamage}
                </span>
              </div>
              <button
                type="button"
                className="hb-dps-reset"
                onClick={onResetDpsMeter}
                title="Reset Live DPS Meter"
                aria-label="Reset DPS Meter"
              >
                ↺
              </button>
            </div>
          )}

          {hud.poisonDebuff && (
            <div className="hb-debuff-pill" role="alert">
              <span>☠ Venom ×{hud.poisonDebuff.stacks}</span>
              <strong>{hud.poisonDebuff.remainingSec.toFixed(1)}s</strong>
              <span className="hb-debuff-tip">Press 4 to cleanse!</span>
            </div>
          )}
        </div>

        {hud.target ? (
          <div
            className={`hb-frame hb-target-frame ${hud.target.tier === 'actboss' ? 'is-actboss' : hud.target.isElite ? 'is-elite' : ''}`}
          >
            <div className="hb-frame-head">
              <span className="hb-level-badge">{hud.target.level}</span>
              <span className="hb-unit-name">
                {hud.target.tier === 'actboss' ? '☠ ' : hud.target.isElite ? '★ ' : ''}
                {hud.target.name}
              </span>
              <span className="hb-distance">{hud.target.distance}px</span>
            </div>
            {(hud.target.affix || hud.target.marked) && (
              <div className="hb-affix-tag">
                {hud.target.affix
                  ? `${hud.target.tier === 'actboss' ? `Act ${hud.actNumber} Boss · ` : hud.target.isElite ? 'Mini-Boss · ' : ''}${hud.target.affix}`
                  : ''}
                {hud.target.marked ? ' · ✨ Lantern Marked (+20% dmg)' : ''}
              </div>
            )}
            <div className="hb-bar hb-bar-enemy">
              <div
                className="hb-bar-fill"
                style={{ width: `${Math.round((hud.target.hp / hud.target.maxHp) * 100)}%` }}
              />
              <span className="hb-bar-text">
                {hud.target.hp} / {hud.target.maxHp}
              </span>
            </div>
          </div>
        ) : !hud.activeBossBar && !hud.areaBanner ? (
          <div className="hb-frame hb-target-empty">
            {hud.runProgress.cleared
              ? `★ Act ${hud.actNumber} Cleared! Click ↻ New Run for fresh loot & bosses`
              : 'Explore Trails · Tab to Target · 1–5 to Cast'}
          </div>
        ) : (
          <div />
        )}

        <div className="hb-right-stack">
          <div className="hb-frame hb-controls-pill">
            <button
              type="button"
              className={`hb-nav-btn ${activeDrawer === 'orin' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('orin')}
              title="Visit Tinker-Smith Orin for +0→+5 Hearth-Forging & Rune Sockets (O)"
            >
              Forge <kbd>O</kbd>
            </button>
            <button
              type="button"
              className={`hb-nav-btn ${activeDrawer === 'stash' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('stash')}
              title="Open 48-Slot Campfire Vault Stash (V)"
            >
              Vault <kbd>V</kbd>
              {hud.stash.length > 0 && <span className="hb-badge-dot">{hud.stash.length}</span>}
            </button>
            <button
              type="button"
              className={`hb-nav-btn ${activeDrawer === 'rowan' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('rowan')}
              title="Visit Kettle-Keeper Rowan for Mystery Relic Gambling & World Tiers"
            >
              Rowan <kbd>R</kbd>
            </button>
            <button
              type="button"
              className={`hb-nav-btn ${activeDrawer === 'camp' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('camp')}
            >
              Camp <kbd>B</kbd>
              {hud.claimableBounties > 0 && <span className="hb-badge-dot is-gold">{hud.claimableBounties}</span>}
            </button>
            <button
              type="button"
              className={`hb-nav-btn ${activeDrawer === 'character' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('character')}
            >
              Gear <kbd>C</kbd>
              {hud.bagCount > 0 && <span className="hb-badge-dot">{hud.bagCount}</span>}
            </button>
            <button
              type="button"
              className={`hb-nav-btn ${activeDrawer === 'talents' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('talents')}
            >
              Talents <kbd>N</kbd>
              {hud.unspentTalents > 0 && <span className="hb-badge-dot is-gold">{hud.unspentTalents}</span>}
            </button>
            <button
              type="button"
              className={`hb-nav-btn ${activeDrawer === 'acts' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('acts')}
            >
              Acts <kbd>M</kbd>
            </button>
            <button
              type="button"
              className={`hb-mute-btn ${activeDrawer === 'sound' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('sound')}
              aria-label="Sound Settings"
              title="Music & Sound Volume"
            >
              {muted ? '🔇' : '🔊'}
            </button>
            <button type="button" className="hb-mute-btn" onClick={onPause} aria-label="Pause" title="Pause (Esc)">
              ⏸
            </button>
          </div>

          <Minimap
            actNumber={hud.actNumber}
            currentArea={hud.currentArea}
            areaWidth={hud.areaWidth}
            areaHeight={hud.areaHeight}
            subZoneName={hud.subZoneName}
            blips={hud.minimapBlips}
            runProgress={hud.runProgress}
            quest={hud.quest}
            shrineActive={hud.shrineActive}
            onHearthstone={onHearthstone}
            onTeleportWaystone={onTeleportWaystone}
            onNewRun={onNewRun}
          />
        </div>
      </header>

      {/* Cinematic Area Transition Banner */}
      {hud.areaBanner && (
        <div key={hud.areaBanner.timestamp} className={`hb-area-banner ${hud.areaBanner.slam ? 'is-slam' : ''}`} aria-live="polite">
          <div className="hb-area-banner-title">{hud.areaBanner.title}</div>
          <div className="hb-area-banner-sub">{hud.areaBanner.subtitle}</div>
        </div>
      )}

      {/* Dramatic Boss Health Bar during Dungeon Boss / Marcus encounters */}
      {hud.activeBossBar && !hud.bossWarning && !hud.areaBanner?.slam && (
        <div className={`hb-cinematic-bossbar ${hud.activeBossBar.phase > 1 ? 'is-phase2' : ''}`}>
          <div className="hb-cinematic-boss-head">
            <strong>{hud.activeBossBar.name}</strong>
            <span>
              {hud.activeBossBar.phase > 1 ? `🔥 PHASE ${hud.activeBossBar.phase} · ` : ''}
              {hud.activeBossBar.subtitle}
            </span>
          </div>
          <div className="hb-bar hb-bar-boss">
            <div
              className="hb-bar-fill"
              style={{ width: `${Math.round((hud.activeBossBar.hp / hud.activeBossBar.maxHp) * 100)}%` }}
            />
            <span className="hb-bar-text">
              {hud.activeBossBar.hp} / {hud.activeBossBar.maxHp}
            </span>
          </div>
        </div>
      )}

      {hud.bossWarning && (
        <div className="hb-boss-warning" role="alert">
          <div className="hb-boss-warning-title">{hud.bossWarning.title}</div>
          <div className="hb-boss-warning-sub">
            {hud.bossWarning.subtitle} — <strong>{hud.bossWarning.remainingSec.toFixed(1)}s</strong>
          </div>
          <div className="hb-boss-warning-bar">
            <div
              className="hb-boss-warning-fill"
              style={{
                width: `${Math.round(((hud.bossWarning.totalSec - hud.bossWarning.remainingSec) / hud.bossWarning.totalSec) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
