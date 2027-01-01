import { useState } from 'react';
import { ACT1_CHASE_EPICS, ACT2_CHASE_EPICS, ALL_CHASE_EPICS } from '../data/items';
import {
  BESTIARY_ENTRIES,
  CAMP_UPGRADES,
  canBuyCampUpgrade,
  getCampUpgradeCost,
} from '../sim/bounties';
import type { CampUpgradeId, HeroHudSnapshot } from '../sim/types';

interface CampfireHubPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onClaimBounty: (bountyId: string) => void;
  onBuyUpgrade: (upgradeId: CampUpgradeId) => void;
}

type HubTab = 'bounties' | 'upgrades' | 'codex';

export function CampfireHubPanel({
  hud,
  onClose,
  onClaimBounty,
  onBuyUpgrade,
}: CampfireHubPanelProps) {
  const [tab, setTab] = useState<HubTab>('bounties');

  return (
    <aside className="hb-drawer hb-drawer-right" aria-label="Campfire Hub">
      <div className="hb-drawer-head">
        <div>
          <h2>Campfire Hub</h2>
          <p className="hb-drawer-sub">
            ✨ <strong>{hud.hearthDust} Hearth Dust</strong> · Codex MF Bonus:{' '}
            <strong className="hb-gold-val">+{hud.codex.discoveredEpics.length * 5}%</strong>
          </p>
        </div>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Campfire Hub">
          ✕
        </button>
      </div>

      <div className="hb-tab-strip" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bounties'}
          className={`hb-tab-btn ${tab === 'bounties' ? 'is-active' : ''}`}
          onClick={() => setTab('bounties')}
        >
          Bounties {hud.claimableBounties > 0 ? `(${hud.claimableBounties})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'upgrades'}
          className={`hb-tab-btn ${tab === 'upgrades' ? 'is-active' : ''}`}
          onClick={() => setTab('upgrades')}
        >
          Camp Upgrades
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'codex'}
          className={`hb-tab-btn ${tab === 'codex' ? 'is-active' : ''}`}
          onClick={() => setTab('codex')}
        >
          Codex ({hud.codex.discoveredEpics.length}/{ALL_CHASE_EPICS.length})
        </button>
      </div>

      {tab === 'bounties' && (
        <div className="hb-hub-list">
          {hud.bounties.map((b) => {
            const pct = Math.min(100, Math.round((b.progress / b.goal) * 100));
            const ready = b.progress >= b.goal;
            return (
              <div key={b.id} className={`hb-bounty-card ${ready ? 'is-ready' : ''}`}>
                <div className="hb-bounty-top">
                  <strong>{b.title}</strong>
                  <span>
                    {b.progress} / {b.goal}
                  </span>
                </div>
                <div className="hb-bar hb-bar-bounty">
                  <div className="hb-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="hb-bounty-foot">
                  <span>
                    +{b.dustReward} Dust · +{b.xpReward} XP
                    {b.grantsLootCache ? ' · 🎁 Rare+ Cache' : ''}
                  </span>
                  <button
                    type="button"
                    className={`hb-mini-btn ${ready ? 'hb-claim-btn' : ''}`}
                    disabled={!ready}
                    onClick={() => onClaimBounty(b.id)}
                  >
                    {ready ? 'Claim!' : 'In Progress'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'upgrades' && (
        <div className="hb-hub-list">
          {CAMP_UPGRADES.map((u) => {
            const rank = hud.campUpgrades[u.id] ?? 0;
            const maxed = rank >= u.maxRank;
            const cost = getCampUpgradeCost(u.id, rank);
            const affordable = canBuyCampUpgrade(u.id, hud.campUpgrades, hud.hearthDust);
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
                    {maxed ? 'Maxed' : `✨ ${cost}`}
                  </button>
                </div>
                <p className="hb-upgrade-desc">{u.description(rank)}</p>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'codex' && (
        <div className="hb-hub-list">
          {[ACT1_CHASE_EPICS, ACT2_CHASE_EPICS].map((epics, i) => (
            <div key={i} className="hb-codex-section">
              <h3>Act {i + 1} Chase Epics (+5% Permanent MF Each)</h3>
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
            <h3>Bestiary</h3>
            {BESTIARY_ENTRIES.map((entry) => {
              const kills = hud.codex.killsByKind[entry.kind] ?? 0;
              return (
                <div key={entry.kind} className="hb-bestiary-row">
                  <div className="hb-bestiary-head">
                    <strong>{entry.name}</strong>
                    <span>{kills} slain</span>
                  </div>
                  <p>{kills > 0 ? entry.lore : 'Defeat this creature to log field notes.'}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
