import type { Lair } from '../sim/lairs';
import { useState } from 'react';
import { ACT1_CHASE_EPICS, ACT2_CHASE_EPICS, ACT3_CHASE_EPICS } from '../data/items';
import { CLASSES } from '../data/classes';
import { STANDING_STEPS } from '../data/standing';
import { getJobDustMult, getStandingLevel } from '../sim/standing';
import { RESIDENTS } from '../data/camp';
import { CollectionCard } from './CollectionCard';
import { GEAR_SETS, NAMED_RARES } from '../data/relics';
import type { BestiaryChapterId } from '../data/bestiary';
import type { DeedId } from '../data/deeds';
import {
  CAMP_UPGRADES,
  canBuyCampUpgrade,
  getCampUpgradeCost,
  getJobNote,
} from '../sim/bounties';
import { countClaimableChapters } from '../sim/bestiary';
import { BestiaryPages } from './BestiaryPages';
import { DeedsList } from './DeedsList';
import { HelpTip } from './HelpTip';
import type { MobKind, CampUpgradeId, HeroHudSnapshot } from '../sim/types';

interface CampfireHubPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onClaimBounty: (bountyId: string) => void;
  onSwapBounty: (bountyId: string) => void;
  onClaimCollection: () => void;
  onBuyUpgrade: (upgradeId: CampUpgradeId) => void;
  onClaimChapter: (id: BestiaryChapterId) => void;
  findLair: (kind: MobKind) => Lair | null;
  onPinLair: (lair: Lair) => void;
  onWearTitle: (id: DeedId) => void;
}

/** What the camp thinks of you, and what comes next. */
function Standing({ points }: { points: number }) {
  const level = getStandingLevel(points);
  const next = STANDING_STEPS[level];
  const from = level > 0 ? STANDING_STEPS[level - 1].need : 0;
  return (
    <div className="hb-standing">
      <div className="hb-bounty-top">
        <strong>🏕️ {level > 0 ? STANDING_STEPS[level - 1].name : 'New in Camp'}</strong>
        <span>{next ? `${points} / ${next.need}` : `${points}`}</span>
      </div>
      <div className="hb-bar hb-bar-bounty">
        <div className="hb-bar-fill" style={{ width: `${next ? Math.round(((points - from) / (next.need - from)) * 100) : 100}%` }} />
      </div>
      <p>{next ? `Next: ${next.text}` : 'Everybody knows your name, and how you take your tea.'}</p>
    </div>
  );
}

type HubTab = 'bounties' | 'upgrades' | 'folk' | 'foes' | 'deeds' | 'codex';

export function CampfireHubPanel({
  hud,
  onClose,
  onClaimBounty,
  onSwapBounty,
  onClaimCollection,
  onBuyUpgrade,
  onClaimChapter,
  findLair,
  onPinLair,
  onWearTitle,
}: CampfireHubPanelProps) {
  const [tab, setTab] = useState<HubTab>('bounties');
  const fullChapters = countClaimableChapters(hud.codex);
  // What can be collected comes first; the others keep their places
  const jobs = [...hud.bounties].sort((a, b) => Number(b.progress >= b.goal) - Number(a.progress >= a.goal));

  return (
    <aside className="hb-drawer hb-drawer-right" aria-label="Campfire Hub">
      <div className="hb-drawer-head">
        <div>
          <h2>Campfire Hub</h2>
          <p className="hb-drawer-sub">
            🎗️ <strong>{hud.keepsakes} Keepsake{hud.keepsakes === 1 ? '' : 's'}</strong> · ✨ {hud.hearthDust} Dust · Magic Find from the Codex:{' '}
            <strong className="hb-gold-val">+{hud.codex.discoveredEpics.length * 5}%</strong>
          </p>
        </div>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Campfire Hub">
          ✕
        </button>
      </div>

      <HelpTip topic="camp" />

      <div className="hb-tab-strip" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bounties'}
          className={`hb-tab-btn ${tab === 'bounties' ? 'is-active' : ''}`}
          onClick={() => setTab('bounties')}
        >
          Jobs {hud.claimableBounties > 0 ? `(${hud.claimableBounties})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'upgrades'}
          className={`hb-tab-btn ${tab === 'upgrades' ? 'is-active' : ''}`}
          onClick={() => setTab('upgrades')}
        >
          Upgrades
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'folk'}
          className={`hb-tab-btn ${tab === 'folk' ? 'is-active' : ''}`}
          onClick={() => setTab('folk')}
        >
          Folk ({hud.residents.length}/{RESIDENTS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'foes'}
          className={`hb-tab-btn ${tab === 'foes' ? 'is-active' : ''}`}
          onClick={() => setTab('foes')}
        >
          Foes {fullChapters > 0 ? `(${fullChapters})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'deeds'}
          className={`hb-tab-btn ${tab === 'deeds' ? 'is-active' : ''}`}
          onClick={() => setTab('deeds')}
        >
          Deeds ({hud.deeds.done.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'codex'}
          className={`hb-tab-btn ${tab === 'codex' ? 'is-active' : ''}`}
          onClick={() => setTab('codex')}
        >
          Codex
        </button>
      </div>

      {tab === 'bounties' && (
        <div className="hb-hub-list">
          {jobs.map((b) => {
            const pct = Math.min(100, Math.round((b.progress / b.goal) * 100));
            const ready = b.progress >= b.goal;
            const note = getJobNote(b);
            return (
              <div key={b.id} className={`hb-bounty-card ${ready ? 'is-ready' : ''} ${b.hard ? 'is-hard' : ''}`}>
                <div className="hb-bounty-top">
                  <strong>
                    {b.hard ? '★ ' : ''}
                    {b.title}
                  </strong>
                  {b.goal > 1 && (
                    <span>
                      {b.progress} / {b.goal}
                    </span>
                  )}
                </div>
                <p className="hb-job-note">
                  {note.ask} <span>— {note.who}</span>
                </p>
                {b.goal > 1 && !ready && (
                  <div className="hb-bar hb-bar-bounty">
                    <div className="hb-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                )}
                <div className="hb-bounty-foot">
                  <span>
                    +{Math.round(b.dustReward * getJobDustMult(hud.camp.standing))} Dust · +{b.xpReward} XP
                    {b.grantsLootCache ? ' · 🎁 Rare+ Cache' : ''}
                    {b.hard ? ' · 🎗️ 1' : ''}
                  </span>
                  <button type="button" className={`hb-mini-btn ${ready ? 'hb-claim-btn' : ''}`} onClick={() => (ready ? onClaimBounty(b.id) : onSwapBounty(b.id))}>
                    {ready ? 'Collect!' : '↻ Swap'}
                  </button>
                </div>
              </div>
            );
          })}
          <Standing points={hud.camp.standing} />
        </div>
      )}

      {tab === 'folk' && (
        <div className="hb-hub-list">
          {RESIDENTS.map((r) => {
            const here = hud.residents.includes(r.id);
            return (
              <div key={r.id} className={`hb-camp-row ${here ? '' : 'is-unknown'}`}>
                <strong>{here ? `${r.icon} ${r.name}` : '???'}</strong>
                <span>{here ? r.title : `${r.missing}.`}</span>
                {here && <em>{r.prompt}</em>}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'upgrades' && (
        <div className="hb-hub-list">
          <p className="hb-camp-note">Paid with 🎗️ Keepsakes. Mini-bosses leave one, act bosses three, and on Heroic one more each.</p>
          {CAMP_UPGRADES.map((u) => {
            const rank = hud.campUpgrades[u.id] ?? 0;
            const maxed = rank >= u.maxRank;
            const cost = getCampUpgradeCost(rank);
            const affordable = canBuyCampUpgrade(u.id, hud.campUpgrades, hud.keepsakes);
            return (
              <div key={u.id} className={`hb-upgrade-card ${maxed ? 'is-maxed' : ''}`}>
                <div className="hb-upgrade-head">
                  <span className="hb-upgrade-icon">{u.icon}</span>
                  <div className="hb-upgrade-info">
                    <strong>{u.name}</strong>
                    <span className="hb-upgrade-rank">
                      Rank {rank} / {u.maxRank}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={`hb-mini-btn ${affordable ? 'hb-claim-btn' : ''}`}
                    disabled={maxed || !affordable}
                    onClick={() => onBuyUpgrade(u.id)}
                  >
                    {maxed ? 'Maxed' : `🎗️ ${cost}`}
                  </button>
                </div>
                <p className="hb-upgrade-desc">{u.description(rank)}</p>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'foes' && <BestiaryPages codex={hud.codex} marks={hud.powerBook.marks} worldTier={hud.worldTier} currentArea={hud.currentArea} findLair={findLair} onPinLair={onPinLair} onClaimChapter={onClaimChapter} />}

      {tab === 'deeds' && <DeedsList hud={hud} onWearTitle={onWearTitle} />}

      {tab === 'codex' && (
        <div className="hb-hub-list">
          <CollectionCard hud={hud} onClaim={onClaimCollection} />
          {[ACT1_CHASE_EPICS, ACT2_CHASE_EPICS, ACT3_CHASE_EPICS.filter((e) => !e.soon)].filter((epics) => epics.length > 0).map((epics, i) => (
            <div key={i} className="hb-codex-section">
              <h3>Act {i + 1} Chase Epics (+5% Magic Find each, for good)</h3>
              <div className="hb-epic-shelf">
                {epics.map((ep) => {
                  const found = hud.codex.discoveredEpics.includes(ep.name);
                  return (
                    <div key={ep.key} className={`hb-codex-epic ${found ? 'is-found' : 'is-hidden'}`}>
                      <strong>{found ? `★ ${ep.name}` : '??? Undiscovered Chase Epic'}</strong>
                      <span>{found ? ep.passiveText : ep.sourceLabel}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="hb-codex-section">
            <h3>Sets</h3>
            <div className="hb-epic-shelf">
              {GEAR_SETS.map((set) => {
                const names = Object.values(set.pieces);
                const found = names.filter((n) => hud.codex.foundRelics?.includes(n));
                return (
                  <div key={set.id} className={`hb-codex-epic is-set ${found.length > 0 ? 'is-found' : 'is-hidden'}`}>
                    <strong>
                      {set.icon} {set.name} ({found.length}/4) · Act {set.act}
                    </strong>
                    <span>{names.map((n) => (found.includes(n) ? `✓ ${n}` : '???')).join(' · ')}</span>
                    {found.length > 0 && <span>{set.fourText}</span>}
                  </div>
                );
              })}
            </div>
            <h3>
              Named Rares ({NAMED_RARES.filter((n) => hud.codex.foundRelics?.includes(n.name)).length}/{NAMED_RARES.length})
            </h3>
            <div className="hb-epic-shelf">
              {NAMED_RARES.map((n) => {
                const found = hud.codex.foundRelics?.includes(n.name);
                return (
                  <div key={n.id} className={`hb-codex-epic is-named ${found ? 'is-found' : 'is-hidden'}`}>
                    <strong>{found ? `✦ ${n.name}` : `??? Changes ${n.spell}`}</strong>
                    <span>{found ? n.text : `${CLASSES[n.classId].name} · Act ${n.act}`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
