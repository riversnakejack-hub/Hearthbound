import { useCallback, useEffect, useRef, useState } from 'react';
import { loadAudioSettings, saveAudioSettings, type AudioSettings } from './audio/audioSettings';
import { cozyAudio } from './audio/sfx';
import { ACT2_FINALE_CARD } from './data/act2Finale';
import { createStarterWeapon } from './data/items';
import { createDefaultCampUpgrades, createDefaultCodex, createInitialBounties } from './sim/bounties';
import { GLOBAL_COOLDOWN_SEC, xpForLevel } from './sim/combat';
import { BAG_MAX_SLOTS, STASH_MAX_SLOTS } from './sim/inventory';
import type {
  ActId,
  CampUpgradeId,
  ClassId,
  GearSlot,
  HeroHudSnapshot,
  RuneId,
  SpellId,
  SpellMorphChoice,
  SpellMorphSlot,
  TalentId,
  TeaId,
  WorldTier,
} from './sim/types';
import { WORLD_HEIGHT, WORLD_WIDTH } from './sim/world';
import { HearthboundCanvas, type GameBridge } from './render/HearthboundCanvas';
import { ActionBar } from './ui/ActionBar';
import { ActsPanel } from './ui/ActsPanel';
import { CampfireHubPanel } from './ui/CampfireHubPanel';
import { CharacterPanel } from './ui/CharacterPanel';
import { FinaleOverlay } from './ui/FinaleOverlay';
import { OrinForgePanel } from './ui/OrinForgePanel';
import { PauseMenu } from './ui/PauseMenu';
import { RowanDialog } from './ui/RowanDialog';
import { SoundPanel } from './ui/SoundPanel';
import { StashPanel } from './ui/StashPanel';
import { TalentPanel } from './ui/TalentPanel';
import { TitleScreen } from './ui/TitleScreen';
import { UnitFrames, type ActiveDrawer } from './ui/UnitFrames';

const INITIAL_HUD: HeroHudSnapshot = {
  name: 'Hearth Warden',
  classId: 'hearth_warden',
  worldTier: 'cozy',
  currentArea: 'overworld',
  areaName: 'Misty Pinewood',
  areaWidth: WORLD_WIDTH,
  areaHeight: WORLD_HEIGHT,
  actNumber: 1,
  actName: 'Misty Pinewood',
  subZoneName: 'Campfire Sanctuary (Safe Hub)',
  activeTea: 'pine_classic',
  level: 1,
  xp: 0,
  xpToNext: xpForLevel(1),
  hp: 160,
  maxHp: 160,
  flaskCharges: 3,
  flaskMaxCharges: 3,
  flaskKillsTowardNext: 0,
  hearthDust: 15,
  sunkenBrass: 0,
  runesOwned: {},
  floodgatesOpened: 0,
  lanternGlowStacks: 0,
  magicFindPct: 0,
  unspentTalents: 1,
  claimableBounties: 0,
  bagCount: 0,
  bagMax: BAG_MAX_SLOTS,
  equipped: {
    weapon: createStarterWeapon(),
    helm: null,
    chest: null,
    boots: null,
    trinket: null,
  },
  bag: [],
  stash: [],
  stashMax: STASH_MAX_SLOTS,
  lockedItemIds: [],
  dpsMeter: null,
  talents: {},
  spellMorphs: {},
  campUpgrades: createDefaultCampUpgrades(),
  bounties: createInitialBounties(),
  codex: createDefaultCodex(),
  runProgress: { slain: 0, total: 36, marcusAlive: true, cleared: false },
  quest: {
    step: 1,
    waystoneLit: false,
    miniBossesSlain: 0,
    miniBossesRequired: 2,
    gateUnsealed: false,
    gateReady: false,
    gateKills: 0,
    gateKillsRequired: 20,
    marcusDefeated: false,
    title: 'Act 1 · Step 1 / 3',
    objective: 'Light the Outskirts Waystone (NE in Lantern Outskirts)',
  },
  shrineActive: null,
  act1Completed: false,
  act2Completed: false,
  interactPrompt: null,
  areaBanner: null,
  activeBossBar: null,
  lastGambledItem: null,
  poisonDebuff: null,
  bossWarning: null,
  minimapBlips: [],
  stats: {
    power: 14,
    vitality: 6,
    critPct: 16,
    hastePct: 0,
    moveSpeedPct: 0,
    magicFindPct: 0,
  },
  unlockedSpellRank: 1,
  gcdRemaining: 0,
  gcdTotal: GLOBAL_COOLDOWN_SEC,
  cooldowns: {},
  activeUltimate: null,
  target: null,
  recentLootBanner: null,
  finale: null,
  statusMessage: 'Loading Act 1: Misty Pinewood...',
};

export function App() {
  const [hud, setHud] = useState<HeroHudSnapshot>(INITIAL_HUD);
  const [sound, setSound] = useState(loadAudioSettings);
  const [drawer, setDrawer] = useState<ActiveDrawer>(null);
  const [showTitle, setShowTitle] = useState(true);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [act2FinaleModalOpen, setAct2FinaleModalOpen] = useState(false);
  const prevAct2Completed = useRef(false);
  const canPause = !showTitle && !hud.finale?.locked && !act2FinaleModalOpen;
  const paused = pauseOpen && canPause;
  const bridgeRef = useRef<GameBridge | null>(null);

  const handleToggleDrawer = useCallback((next: ActiveDrawer) => {
    setDrawer((prev) => (next === null ? null : prev === next ? null : next));
  }, []);

  const handleCast = useCallback((spellId: SpellId) => bridgeRef.current?.castSpell(spellId), []);
  const handleTabTarget = useCallback(() => bridgeRef.current?.tabTarget(), []);
  const handleUseFlask = useCallback(() => bridgeRef.current?.useFlask(), []);
  const handleInteract = useCallback(() => bridgeRef.current?.interact(), []);
  const handleBrewTea = useCallback((teaId: TeaId) => bridgeRef.current?.brewTea(teaId), []);
  const handleSwitchClass = useCallback((classId: ClassId) => bridgeRef.current?.switchClass(classId), []);
  const handleSetWorldTier = useCallback((tier: WorldTier) => bridgeRef.current?.setWorldTier(tier), []);
  const handleGambleSlot = useCallback((slot: GearSlot) => bridgeRef.current?.gambleSlot(slot), []);
  const handleHearthstone = useCallback(() => bridgeRef.current?.hearthstone(), []);
  const handleTeleportWaystone = useCallback(() => bridgeRef.current?.teleportWaystone(), []);
  const handleNewRun = useCallback(() => bridgeRef.current?.resetRun(), []);
  const handleClaimBounty = useCallback((id: string) => bridgeRef.current?.claimBounty(id), []);
  const handleBuyUpgrade = useCallback((id: CampUpgradeId) => bridgeRef.current?.buyCampUpgrade(id), []);
  const handleEquip = useCallback((id: string) => bridgeRef.current?.equipFromBag(id), []);
  const handleSalvage = useCallback((id: string) => bridgeRef.current?.salvageItem(id), []);
  const handleSalvageJunk = useCallback(() => bridgeRef.current?.salvageJunk(), []);
  const handleSalvageDowngrades = useCallback(() => bridgeRef.current?.salvageDowngrades(), []);
  const handleToggleLock = useCallback((id: string) => bridgeRef.current?.toggleLock(id), []);
  const handleDepositStash = useCallback((id: string) => bridgeRef.current?.depositToStash(id), []);
  const handleWithdrawStash = useCallback((id: string) => bridgeRef.current?.withdrawFromStash(id), []);
  const handleSortStash = useCallback(() => bridgeRef.current?.sortStash(), []);
  const handleResetDpsMeter = useCallback(() => bridgeRef.current?.resetDpsMeter(), []);
  const handleEnchant = useCallback((slot: GearSlot) => bridgeRef.current?.enchantSlot(slot), []);
  const handleForgeSlot = useCallback((slot: GearSlot) => bridgeRef.current?.forgeSlot(slot), []);
  const handleSocketRune = useCallback((slot: GearSlot, runeId: RuneId) => bridgeRef.current?.socketRune(slot, runeId), []);
  const handleTravelAct = useCallback((act: ActId) => {
    bridgeRef.current?.travelToAct(act);
    setDrawer(null);
  }, []);
  const handleAllocateTalent = useCallback((id: TalentId) => bridgeRef.current?.allocateTalent(id), []);
  const handleResetTalents = useCallback(() => bridgeRef.current?.resetTalents(), []);
  const handleSelectMorph = useCallback(
    (slot: SpellMorphSlot, choice: SpellMorphChoice) => bridgeRef.current?.selectMorph(slot, choice),
    [],
  );
  const handleResetSave = useCallback(() => {
    bridgeRef.current?.resetSave();
    setDrawer(null);
  }, []);

  const handleContinueFinale = useCallback(() => bridgeRef.current?.continueFinale(), []);
  const handleSkipFinale = useCallback(() => bridgeRef.current?.skipFinale(), []);

  const handleStartWithClass = useCallback((classId: ClassId) => {
    bridgeRef.current?.switchClass(classId);
    setShowTitle(false);
    setDrawer(null);
  }, []);

  const handlePause = useCallback(() => {
    cozyAudio.stopMarcusRattle();
    setDrawer(null);
    setPauseOpen(true);
  }, []);
  const handleResume = useCallback(() => setPauseOpen(false), []);
  const handleEscape = () => {
    if (paused) handleResume();
    else if (drawer) setDrawer(null);
    else if (canPause) handlePause();
  };

  const handleSoundChange = useCallback((next: AudioSettings) => {
    setSound(next);
    cozyAudio.setVolumes(next);
    cozyAudio.unlock();
    saveAudioSettings(next);
  }, []);

  useEffect(() => {
    const unlock = () => cozyAudio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (hud.act2Completed && !prevAct2Completed.current && hud.actNumber === 2) {
      setAct2FinaleModalOpen(true);
    }
    prevAct2Completed.current = hud.act2Completed;
  }, [hud.act2Completed, hud.actNumber]);

  useEffect(() => {
    const onVisibility = () => {
      cozyAudio.setPaused(document.hidden);
      // Nobody should come back to a fight already in full swing
      if (document.hidden && canPause) handlePause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [canPause, handlePause]);

  return (
    <main className="hb-shell">
      <HearthboundCanvas
        onHudUpdate={setHud}
        bridgeRef={bridgeRef}
        paused={paused}
        onEscape={handleEscape}
        onToggleDrawer={handleToggleDrawer}
      />

      <FinaleOverlay hud={hud} onContinue={handleContinueFinale} onSkip={handleSkipFinale} />

      {!showTitle && !hud.finale?.locked && (
        <>
          <UnitFrames
            hud={hud}
            muted={sound.muted}
            activeDrawer={drawer}
            onPause={handlePause}
            onToggleDrawer={handleToggleDrawer}
            onBrewTea={handleBrewTea}
            onSwitchClass={handleSwitchClass}
            onSetWorldTier={handleSetWorldTier}
            onResetDpsMeter={handleResetDpsMeter}
            onHearthstone={handleHearthstone}
            onTeleportWaystone={handleTeleportWaystone}
            onNewRun={handleNewRun}
          />

          {drawer === 'character' && (
            <CharacterPanel
              hud={hud}
              onClose={() => setDrawer(null)}
              onEquipFromBag={handleEquip}
              onSalvageItem={handleSalvage}
              onSalvageJunk={handleSalvageJunk}
              onSalvageDowngrades={handleSalvageDowngrades}
              onToggleLock={handleToggleLock}
              onOpenStash={() => setDrawer('stash')}
              onEnchantSlot={handleEnchant}
            />
          )}

          {drawer === 'stash' && (
            <StashPanel
              hud={hud}
              onClose={() => setDrawer(null)}
              onDeposit={handleDepositStash}
              onWithdraw={handleWithdrawStash}
              onToggleLock={handleToggleLock}
              onSortStash={handleSortStash}
            />
          )}

          {drawer === 'talents' && (
            <TalentPanel
              hud={hud}
              onClose={() => setDrawer(null)}
              onAllocate={handleAllocateTalent}
              onResetTalents={handleResetTalents}
              onSelectMorph={handleSelectMorph}
            />
          )}

          {drawer === 'camp' && (
            <CampfireHubPanel
              hud={hud}
              onClose={() => setDrawer(null)}
              onClaimBounty={handleClaimBounty}
              onBuyUpgrade={handleBuyUpgrade}
            />
          )}

          {drawer === 'rowan' && (
            <RowanDialog
              hud={hud}
              onClose={() => setDrawer(null)}
              onGambleSlot={handleGambleSlot}
              onSetWorldTier={handleSetWorldTier}
            />
          )}

          {drawer === 'orin' && (
            <OrinForgePanel
              hud={hud}
              onClose={() => setDrawer(null)}
              onForgeSlot={handleForgeSlot}
              onSocketRune={handleSocketRune}
            />
          )}

          {drawer === 'acts' && (
            <ActsPanel
              hud={hud}
              onClose={() => setDrawer(null)}
              onSwitchClass={handleSwitchClass}
              onTravelAct={handleTravelAct}
              onResetSave={handleResetSave}
            />
          )}

          <ActionBar
            hud={hud}
            onCast={handleCast}
            onTabTarget={handleTabTarget}
            onUseFlask={handleUseFlask}
            onInteract={handleInteract}
          />
        </>
      )}

      {showTitle && (
        <TitleScreen
          hud={hud}
          onStartClass={handleStartWithClass}
          onContinue={() => {
            setShowTitle(false);
            setDrawer(null);
          }}
          muted={sound.muted}
          onToggleSound={() => handleToggleDrawer('sound')}
        />
      )}

      {paused && (
        <PauseMenu
          settings={sound}
          onChange={handleSoundChange}
          onPreviewEffects={() => cozyAudio.playChestOpen()}
          onResume={handleResume}
        />
      )}

      {drawer === 'sound' && (
        <SoundPanel
          settings={sound}
          onChange={handleSoundChange}
          onPreviewEffects={() => cozyAudio.playChestOpen()}
          onClose={() => setDrawer(null)}
        />
      )}

      {act2FinaleModalOpen && (
        <div className="hb-act2-finale-backdrop" role="dialog" aria-label="Act 2 Complete">
          <div className="hb-act2-finale-card">
            <div className="hb-act2-finale-crest">{ACT2_FINALE_CARD.crest}</div>
            <h2>{ACT2_FINALE_CARD.title}</h2>
            <blockquote>{ACT2_FINALE_CARD.quote}</blockquote>
            <div className="hb-act2-finale-next">
              <span>{ACT2_FINALE_CARD.nextLabel}</span>
              <strong>{ACT2_FINALE_CARD.nextTitle}</strong>
            </div>
            <button
              type="button"
              className="hb-nav-btn hb-claim-btn"
              onClick={() => {
                setAct2FinaleModalOpen(false);
                bridgeRef.current?.hearthstone();
              }}
            >
              {ACT2_FINALE_CARD.button}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
