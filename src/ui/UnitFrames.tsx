import { getShownParts } from '../sim/newcomer';
import { countWaitingAtHome } from '../sim/homeSteps';
import { describeVows } from '../sim/vows';
import { useState } from 'react';
import { SPELL_MAP } from '../data/spells';
import { countClaimableChapters } from '../sim/bestiary';
import { DEED_MAP } from '../sim/deeds';
import { toPaces } from '../sim/twists';
import { MEAL_MAP } from '../data/camp';
import { GARDEN_RECIPE_MAP } from '../data/housing';
import { getJokeLevelMedal } from '../sim/jokeLevel';
import { BLESSINGS } from '../data/wilds';
import { WORLD_TIERS } from '../sim/difficulty';
import { CAMPFIRE_TEAS } from '../sim/world';
import type { ClassId, HeroHudSnapshot, ResidentId, TeaId, WorldTier, Vec2 } from '../sim/types';
import { Minimap } from './Minimap';
import { getWaitingMorphs } from '../sim/morphs';
import { getQuestTrack } from './storyQuestTrack';

export type ActiveDrawer = 'character' | 'talents' | 'acts' | 'camp' | 'rowan' | 'stash' | 'orin' | 'travel' | 'quests' | 'housing' | 'sound' | 'map' | ResidentId | null;

interface UnitFramesProps {
  hud: HeroHudSnapshot;
  activeSaveName: string | null;
  muted: boolean;
  activeDrawer: ActiveDrawer;
  onPause: () => void;
  onQuickSave: () => void;
  onToggleNightfall: () => void;
  onOpenBossRush: () => void;
  onToggleDrawer: (drawer: Exclude<ActiveDrawer, null>) => void;
  /** Where the hero wants to go, if that is in this area. */
  mapPin: Vec2 | null;
  onBrewTea: (teaId: TeaId) => void;
  onSwitchClass: (classId: ClassId) => void;
  onSetWorldTier: (tier: WorldTier) => void;
  onResetDpsMeter: () => void;
  onHearthstone: () => void;
  onToggleMount: () => void;
  onEatPackedMeal: (index?: number) => void;
  onTeleportWaystone: () => void;
  onNewRun: () => void;
}

const TEA_ORDER: readonly TeaId[] = ['pine_classic', 'misty_mint', 'spiced_cider', 'starlight_chamomile'];

export function UnitFrames({
  hud,
  activeSaveName,
  muted,
  activeDrawer,
  onPause,
  onQuickSave,
  onToggleNightfall,
  onOpenBossRush,
  onToggleDrawer,
  mapPin,
  onBrewTea,
  onSwitchClass,
  onSetWorldTier,
  onResetDpsMeter,
  onHearthstone,
  onToggleMount,
  onEatPackedMeal,
  onTeleportWaystone,
  onNewRun,
}: UnitFramesProps) {
  const [showsSpells, setShowsSpells] = useState(false);
  const campClaims = hud.claimableBounties + countClaimableChapters(hud.codex);
  const waitingAtHome = countWaitingAtHome(hud.housing, hud.trips, Date.now());
  const hpPct = Math.round((hud.hp / hud.maxHp) * 100);
  const lowHpDanger = hud.hp > 0 && hpPct <= 28;
  const xpPct = Math.round((hud.xp / hud.xpToNext) * 100);

  // One bar for one boss. Its own frame is only for when the big bar makes room for a banner or a warning
  const isBossInBar = hud.activeBossBar !== null && hud.activeBossBar.mobId === hud.target?.id && !hud.bossWarning && !hud.areaBanner;
  const waitingMorphs = getWaitingMorphs(hud.classId, hud.level, hud.spellMorphs).length;
  const shown = getShownParts({ level: hud.level, worldTier: hud.worldTier, tea: hud.activeTea, isNight: hud.nightfall.active, act1Completed: hud.act1Completed });
  return (
    <>
      {lowHpDanger && <div className="hb-low-hp-vignette" aria-hidden="true" />}
      <header
        className={`hb-top-hud ${hud.activeBossBar ? 'is-boss-fight' : ''}`}
        // A clicked button keeps the focus, and then Space would press it again instead of hopping
        onClick={(e) => e.detail > 0 && (document.activeElement as HTMLElement | null)?.blur()}
      >
        <div className="hb-left-stack">
          <div className="hb-frame hb-player-frame">
            <div className="hb-frame-head">
              <span className="hb-level-badge">{hud.level}</span>
              <span className="hb-unit-name">
                {hud.name}
                {activeSaveName && <em className="hb-save-tag">{activeSaveName}</em>}
                {hud.deeds.title && <i className="hb-hero-title">{DEED_MAP[hud.deeds.title].title}</i>}
              </span>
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
                  title="Ember Pyromancer — 6-Spell Ranged Mage (Phoenix Mortar & Supernova!)"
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
              {hud.flaskShield > 0 && <div className="hb-bar-shield" style={{ width: `${Math.min(100, (hud.flaskShield / hud.maxHp) * 100)}%` }} />}
              <span className="hb-bar-text">
                {hud.hp} / {hud.maxHp}{hud.flaskShield > 0 ? ` +${hud.flaskShield}` : ''}
              </span>
            </div>
            <div className="hb-bar hb-bar-xp" aria-label={`Experience ${hud.xp} of ${hud.xpToNext}`} title={hud.rest > 0 ? 'Well rested! Foes give half again as much XP until the light part of the bar is used up. Time away fills it again.' : undefined}>
              {hud.rest > 0 && <div className="hb-bar-rest" style={{ width: `${Math.min(100, xpPct + hud.rest * 100)}%` }} />}
              <div className="hb-bar-fill" style={{ width: `${xpPct}%` }} />
              <span className="hb-bar-text">
                {hud.rest > 0 && '💤 '}XP {hud.xp} / {hud.xpToNext}
              </span>
            </div>
            <div className="hb-sub-badges">
              <span className="hb-pill-badge" title="Lantern Glow increases Magic Find & XP as you clear camps">
                🏮 ×{hud.lanternGlowStacks} · Magic Find +{hud.magicFindPct}%
              </span>
              <span className="hb-pill-badge">✨ {hud.hearthDust} Dust</span>
              {hud.lanternsLit > 0 && (
                <span className="hb-pill-badge hb-vow-badge" title={describeVows(hud.vows.lit[hud.actNumber] ?? {})}>
                  🏮 {hud.lanternsLit} {hud.lanternsLit === 1 ? 'vow lantern' : 'vow lanterns'}
                </span>
              )}
              {hud.blessing && (
                <span className="hb-pill-badge hb-blessing-badge" title={BLESSINGS[hud.blessing.id].text}>
                  {BLESSINGS[hud.blessing.id].icon} {BLESSINGS[hud.blessing.id].text} · {hud.blessing.remainingSec}s
                </span>
              )}
              {hud.camp.meal && (
                <span className="hb-pill-badge" title={`${MEAL_MAP[hud.camp.meal].name}, until your next New Run`}>
                  {MEAL_MAP[hud.camp.meal].icon} {MEAL_MAP[hud.camp.meal].effect}
                </span>
              )}
              {hud.housing.activeBuff && (
                <span
                  className="hb-pill-badge hb-garden-buff-badge"
                  title={`${GARDEN_RECIPE_MAP[hud.housing.activeBuff.id].name} — ${GARDEN_RECIPE_MAP[hud.housing.activeBuff.id].effectText}`}
                >
                  {GARDEN_RECIPE_MAP[hud.housing.activeBuff.id].icon} {GARDEN_RECIPE_MAP[hud.housing.activeBuff.id].name} ·{' '}
                  {Math.ceil(hud.housing.activeBuff.remainingSec / 60)}m
                </span>
              )}
              {(hud.housing.lunchbox?.length ?? 0) > 0 && (
                <button
                  type="button"
                  className="hb-pill-badge hb-lunchbox"
                  onClick={() => onEatPackedMeal(0)}
                  title={`Packed suppers: ${hud.housing.lunchbox!.map((m) => GARDEN_RECIPE_MAP[m.id].name).join(', ')}. Press F to eat the first one`}
                >
                  🍱 {hud.housing.lunchbox!.length} · {GARDEN_RECIPE_MAP[hud.housing.lunchbox![0].id].icon} F
                </button>
              )}
              {hud.snailMount.unlocked && (
                <button
                  type="button"
                  className={`hb-pill-badge hb-snail-btn ${hud.snailMount.mounted ? 'is-mounted' : ''}`}
                  onClick={onToggleMount}
                  disabled={hud.snailMount.dismountCooldownSec > 0.05}
                  title="Ride Mossback the Giant Moss-Snail outdoors (+45% speed on roads, +25% off-road; shell matches Orin's Cloak dye). Hotkey: Z"
                >
                  🐌{' '}
                  {hud.snailMount.mounted
                    ? `Riding (+${hud.snailMount.speedBonusPct}%${hud.snailMount.onRoad ? ' Road' : ''})`
                    : hud.snailMount.dismountCooldownSec > 0.05
                      ? `Mossback (${hud.snailMount.dismountCooldownSec.toFixed(1)}s)`
                      : 'Ride [Z]'}
                </button>
              )}
              {(hud.actNumber === 2 || hud.sunkenBrass > 0) && (
                <span className="hb-pill-badge hb-brass-badge" title="Sunken Brass Shards — used at Tinker-Smith Orin (O) for +0→+5 Hearth-Forging">
                  ⚙️ {hud.sunkenBrass} Brass
                </span>
              )}
              {hud.deepKettle.bestFloor > 0 && (
                <span className="hb-pill-badge hb-kettle-badge" title={`Deep Kettle Endless Delve · ${hud.deepKettle.totalFloorsCleared} total floors cleared`}>
                  🪜 Kettle Best F{hud.deepKettle.bestFloor}
                </span>
              )}
            </div>
          </div>

          {shown.kettle && (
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
                    aria-label={`${tea.name}: ${tea.effectSummary}`}
                    data-tip={`${tea.name}\n${tea.effectSummary}`}
                  >
                    <span>{tea.icon}</span>
                  </button>
                );
              })}
              <span className="hb-tea-active-label">{CAMPFIRE_TEAS[hud.activeTea].name}</span>
            </div>
          )}

          {shown.tiers && (
            <div className="hb-frame hb-tier-strip" role="group" aria-label="World Tier Difficulty">
              <span className="hb-tea-title">Tier:</span>
              {(['cozy', 'adventurer', 'heroic'] as WorldTier[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`hb-tier-pill-btn ${hud.worldTier === t ? 'is-active' : ''}`}
                  onClick={() => onSetWorldTier(t)}
                  data-tip={`${WORLD_TIERS[t].badge.split(' ').slice(1).join(' ')}\n${WORLD_TIERS[t].description}`}
                >
                  {WORLD_TIERS[t].badge.split(' ')[0]} <span>{WORLD_TIERS[t].badge.split(' ').slice(1).join(' ')}</span>
                </button>
              ))}
              {shown.nightfall && (
                <button
                  type="button"
                  className={`hb-tier-pill-btn hb-night-btn ${hud.nightfall.active ? 'is-active' : ''}`}
                  onClick={onToggleNightfall}
                  title={
                    hud.nightfall.active
                      ? 'Nightfall Active (foes hit 15% harder, +25% Magic Find, 1.25× Epics; lit road lanterns grant +10% Haste). Click at Camp to return to Day.'
                      : 'Shift to Nightfall at Campfire Sanctuary or The Dry Pier (+25% Magic Find, 1.25× Epics, glowing road lanterns).'
                  }
                >
                  {hud.nightfall.active ? '🌙 Night' : '☀️ Day'}
                </button>
              )}
            </div>
          )}

          {hud.nightfall.active && hud.nightfall.inLanternLight && (
            <div className="hb-debuff-pill is-lantern-lit" role="status">
              <span>🏮 Lantern-Lit</span>
              <strong>+10% Haste</strong>
              <span className="hb-debuff-tip">Warm glow heals &amp; steadies you</span>
            </div>
          )}

          {hud.classProc.readySec > 0.05 && (
            <div className="hb-debuff-pill is-proc-lit" role="status" title={hud.classProc.shortTip}>
              <span>
                {hud.classProc.icon} {hud.classProc.name}
              </span>
              <strong>{hud.classProc.readySec.toFixed(1)}s</strong>
              <span className="hb-debuff-tip">Empowered spell ready!</span>
            </div>
          )}

          {hud.momentum.activeSec > 0.05 && (
            <div className="hb-debuff-pill is-momentum" role="status">
              <span>⚡ Momentum ×{hud.momentum.streakCount}</span>
              <strong>+12% Spd</strong>
              <span className="hb-debuff-tip">{hud.momentum.activeSec.toFixed(1)}s</span>
            </div>
          )}

          {hud.fallingStar.active && (
            <div className="hb-debuff-pill is-star-race" role="status">
              <span>🌠 Falling Star!</span>
              <strong>{Math.ceil(hud.fallingStar.remainingSec)}s</strong>
              <span className="hb-debuff-tip">
                {hud.fallingStar.rivalName ? `Race ${hud.fallingStar.rivalName}!` : 'Follow the star on Minimap!'}
              </span>
            </div>
          )}

          {hud.fallingStar.starlightBuffSec > 0.1 && (
            <div className="hb-debuff-pill is-proc-lit" role="status">
              <span>✨ Starlight Surge</span>
              <strong>+15% Pwr · +12% Haste</strong>
              <span className="hb-debuff-tip">{Math.ceil(hud.fallingStar.starlightBuffSec)}s</span>
            </div>
          )}

          {hud.bossRush.active && (
            <div className="hb-frame hb-kettle-hud is-boss" role="status">
              <div className="hb-kettle-hud-top">
                <strong>
                  🏆 Boss Rush · {hud.bossRush.stageIndex + 1}/{hud.bossRush.totalStages}
                </strong>
                <span className="hb-kettle-mutator">
                  ⏱ {Math.floor(hud.bossRush.elapsedSec / 60)}:{String(Math.floor(hud.bossRush.elapsedSec % 60)).padStart(2, '0')}
                </span>
              </div>
              <div className="hb-kettle-hud-sub">
                <span>☠ {hud.bossRush.bossName} · 1 Flask (+1 every 3 kills)</span>
              </div>
            </div>
          )}

          {hud.dpsMeter && (
            <div className="hb-frame hb-dps-meter" aria-label="Live DPS Meter">
              <button
                type="button"
                className="hb-dps-main"
                aria-expanded={showsSpells}
                title={showsSpells ? 'Hide damage by spell' : 'Show damage by spell'}
                onClick={() => setShowsSpells(!showsSpells)}
              >
                <span className="hb-dps-label">🎯 DPS</span>
                <strong className="hb-dps-val">{hud.dpsMeter.dps}</strong>
                <span className="hb-dps-sub">
                  Peak {hud.dpsMeter.peakHit} · Total {hud.dpsMeter.totalDamage} {showsSpells ? '▴' : '▾'}
                </span>
              </button>
              <button
                type="button"
                className="hb-dps-reset"
                onClick={onResetDpsMeter}
                title="Reset Live DPS Meter"
                aria-label="Reset DPS Meter"
              >
                ↺
              </button>
              {showsSpells && (
                <ul className="hb-dps-spells">
                  {hud.dpsMeter.bySpell.slice(0, 7).map(({ spellId, damage, pct }) => (
                    <li key={spellId ?? 'other'}>
                      <span>{spellId ? SPELL_MAP[spellId].name : 'Talents & gear'}</span>
                      <i style={{ width: `${Math.max(3, pct * 0.7)}px` }} />
                      <b>{pct}%</b>
                      <em>{damage}</em>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {hud.deepKettle.active && (
            <div
              className={`hb-frame hb-kettle-hud ${hud.deepKettle.floorCleared ? 'is-clear' : hud.deepKettle.isBossFloor ? 'is-boss' : ''}`}
              role="status"
              title={hud.deepKettle.mutatorText}
            >
              <div className="hb-kettle-hud-top">
                <strong>
                  {hud.deepKettle.isBossFloor ? '☠' : '🪜'} Deep Kettle · Floor {hud.deepKettle.floor}
                </strong>
                <span className="hb-kettle-mutator">
                  {hud.deepKettle.mutatorIcon} {hud.deepKettle.mutatorName}
                </span>
              </div>
              <div className="hb-kettle-hud-sub">
                <span>
                  {hud.deepKettle.floorCleared
                    ? `✨ Floor Clear — Descend East to F${hud.deepKettle.floor + 1}!`
                    : `${hud.deepKettle.foesLeft} foe${hud.deepKettle.foesLeft === 1 ? '' : 's'} left · ${hud.deepKettle.mutatorText}`}
                </span>
                {hud.deepKettle.bestFloor > 0 && <span className="hb-kettle-best">Best F{hud.deepKettle.bestFloor}</span>}
              </div>
              {hud.deepKettle.sips.length > 0 && (
                <ul className="hb-kettle-sips" aria-label="Sips so far">
                  {hud.deepKettle.sips.map((s) => (
                    <li key={s.id} className={s.isWild ? 'is-wild' : ''} title={`${s.name}: ${s.text}`}>
                      {s.icon}
                      {s.count > 1 && <b>{s.count}</b>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {hud.jokeLevel.active && (() => {
            const medal = getJokeLevelMedal(hud.jokeLevel.bestClearSec);
            return (
              <div className={`hb-frame hb-kettle-hud hb-joke-hud ${hud.jokeLevel.foesLeft === 0 ? 'is-clear' : ''}`} role="status">
                <div className="hb-kettle-hud-top">
                  <strong>🫖 The Steeped Pasture</strong>
                  <span className="hb-kettle-mutator">
                    {hud.jokeLevel.foesLeft === 0 ? '✨ Tea Party Crashed!' : `${hud.jokeLevel.foesLeft} foes left`}
                  </span>
                </div>
                <div className="hb-kettle-hud-sub">
                  <span>
                    {hud.jokeLevel.foesLeft === 0
                      ? '👑 The Sovereign is steeped! Take the western portal back to camp.'
                      : `Defeat The Sovereign · Clears: ${hud.jokeLevel.clears}${medal ? ` · ${medal.icon} ${Math.round(hud.jokeLevel.bestClearSec!)}s` : ''}`}
                  </span>
                </div>
              </div>
            );
          })()}

          {hud.poisonDebuff && (
            <div className="hb-debuff-pill" role="alert">
              <span>☠ Venom ×{hud.poisonDebuff.stacks}</span>
              <strong>{hud.poisonDebuff.remainingSec.toFixed(1)}s</strong>
              <span className="hb-debuff-tip">Press 4 to cleanse!</span>
            </div>
          )}

          {hud.offBalance && (
            <div
              className="hb-debuff-pill is-offbalance"
              role="status"
              title="Consecutive boss ground hits stack extra damage — dodge cleanly for 7s to reset!"
            >
              <span>⚡ Off-Balance ×{hud.offBalance.stacks}</span>
              <strong>+{hud.offBalance.bonusPct}%</strong>
              <span className="hb-debuff-tip">{hud.offBalance.remainingSec.toFixed(1)}s · Weaker heals. Dodge!</span>
            </div>
          )}

          {hud.slowRemainingSec > 0.1 && (
            <div className="hb-debuff-pill is-slow" role="status">
              <span>🕸️ Hobbled</span>
              <strong>{hud.slowRemainingSec.toFixed(1)}s</strong>
              <span className="hb-debuff-tip">Space to hop free!</span>
            </div>
          )}

          {hud.ironbarkWardSec > 0.1 && (
            <div className="hb-debuff-pill is-ward" role="status">
              <span>🛡️ Ward (-30% dmg)</span>
              <strong>{hud.ironbarkWardSec.toFixed(1)}s</strong>
            </div>
          )}
        </div>

        {hud.target && !isBossInBar ? (
          <div
            className={`hb-frame hb-target-frame ${hud.target.tier === 'actboss' ? 'is-actboss' : hud.target.isElite ? 'is-elite' : ''}`}
          >
            <div className="hb-frame-head">
              <span className="hb-level-badge">{hud.target.level}</span>
              <span className="hb-unit-name">
                {hud.target.tier === 'actboss' ? '☠ ' : hud.target.isElite ? '★ ' : ''}
                {hud.target.name}
              </span>
              <span className="hb-distance">{toPaces(hud.target.distance)} paces</span>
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
        ) : !hud.activeBossBar && !hud.areaBanner && hud.runProgress.cleared ? (
          <div className="hb-frame hb-target-empty">{`★ Act ${hud.actNumber} Cleared! Click ↻ New Run for fresh loot & bosses`}</div>
        ) : (
          <div />
        )}

        <div className="hb-right-stack">
          <div className="hb-frame hb-controls-pill">
            <button
              type="button"
              className={`hb-nav-btn ${activeDrawer === 'housing' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('housing')}
              title="Hearthside Cottage & Garden — Decorate freely, grow crops & cook buff dishes"
            >
              🏡 Cottage
              {waitingAtHome > 0 && <span className="hb-badge-dot is-gold">{waitingAtHome}</span>}
            </button>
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
              {campClaims > 0 && <span className="hb-badge-dot is-gold">{campClaims}</span>}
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
              {waitingMorphs > 0 && (
                <span className="hb-badge-dot is-morph" title={`${waitingMorphs} Spell Morph${waitingMorphs > 1 ? 's' : ''} to choose`}>
                  ✦
                </span>
              )}
            </button>
            <button
              type="button"
              className={`hb-nav-btn ${activeDrawer === 'acts' ? 'is-active' : ''}`}
              onClick={() => onToggleDrawer('acts')}
            >
              Acts <kbd>M</kbd>
            </button>
            {hud.act1Completed && (
              <button
                type="button"
                className="hb-nav-btn"
                onClick={onOpenBossRush}
                title="Boss Rush Gauntlet — Fight every boss back-to-back for Best Time!"
              >
                🏆 Rush
              </button>
            )}
            <button
              type="button"
              className="hb-mute-btn"
              onClick={onQuickSave}
              aria-label="Quick Save"
              title="Quick Save Now (F5)"
            >
              💾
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
            cottageRoom={hud.cottageRoom}
            housing={hud.housing}
            runProgress={hud.runProgress}
            quest={hud.quest}
            storyQuest={getQuestTrack(hud)}
            onOpenQuests={() => onToggleDrawer('quests')}
            pin={mapPin}
            onOpenMap={() => onToggleDrawer('map')}
            shrineActive={hud.shrineActive}
            onHearthstone={onHearthstone}
            onTeleportWaystone={onTeleportWaystone}
            // Home is always lit, so a second lit stone means there is somewhere to go
            canTravel={hud.travelStops.filter((s) => s.lit).length > 1}
            tide={hud.tideState}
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

      {/* Dramatic Boss Health Bar during boss encounters. Banners share its place, so it waits for them. */}
      {hud.activeBossBar && !hud.bossWarning && !hud.areaBanner && (
        <div className={`hb-cinematic-bossbar ${hud.activeBossBar.phase > 1 ? 'is-phase2' : ''}`}>
          <div className="hb-cinematic-boss-head">
            <strong>{hud.activeBossBar.name}</strong>
            <span>
              {isBossInBar && hud.target?.marked ? '✨ Marked · ' : ''}
              {hud.activeBossBar.phase > 1 ? `Part ${hud.activeBossBar.phase} · ` : ''}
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
