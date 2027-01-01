import { useState } from 'react';
import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { BRANCHES_BY_CLASS, getTalentsForClass } from '../data/talents';
import { canAllocateTalent, getNextTalentPointLevel, getTalentLockReason } from '../sim/talents';
import { getWaitingMorphs, isMorphUnlocked } from '../sim/morphs';
import { HelpTip } from './HelpTip';
import type { HeroHudSnapshot, SpellMorphChoice, SpellMorphSlot, TalentId } from '../sim/types';

interface TalentPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onAllocate: (id: TalentId) => void;
  onResetTalents: () => void;
  onSelectMorph: (slot: SpellMorphSlot, choice: SpellMorphChoice) => void;
}

export function TalentPanel({
  hud,
  onClose,
  onAllocate,
  onResetTalents,
  onSelectMorph,
}: TalentPanelProps) {
  const waiting = getWaitingMorphs(hud.classId, hud.level, hud.spellMorphs);
  // Straight to what there is to do
  const [tab, setTab] = useState<'talents' | 'morphs'>(waiting.length > 0 && hud.unspentTalents === 0 ? 'morphs' : 'talents');
  const branches = BRANCHES_BY_CLASS[hud.classId];
  const classTalents = getTalentsForClass(hud.classId);
  const morphGroups = SPELL_MORPHS_BY_CLASS[hud.classId];

  return (
    <aside className="hb-drawer hb-drawer-right" aria-label="Talents & Spell Morphs">
      <div className="hb-drawer-head">
        <div>
          <h2>{hud.name} Build</h2>
          <p className="hb-drawer-sub">
            Points: <strong className="hb-gold-val">{hud.unspentTalents}</strong> (next at Lv{' '}
            {getNextTalentPointLevel(hud.level)}) · Rank{' '}
            {hud.unlockedSpellRank === 1
              ? 'I'
              : hud.unlockedSpellRank === 2
                ? 'II'
                : hud.unlockedSpellRank === 3
                  ? 'III'
                  : 'IV'}{' '}
            Spells
          </p>
        </div>
        <div className="hb-head-actions">
          {tab === 'talents' && (
            <button type="button" className="hb-mini-btn" onClick={onResetTalents}>
              Reset
            </button>
          )}
          <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Talent Tree">
            ✕
          </button>
        </div>
      </div>

      <div className="hb-tab-strip hb-tab-two" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'talents'}
          className={`hb-tab-btn ${tab === 'talents' ? 'is-active' : ''}`}
          onClick={() => setTab('talents')}
        >
          Talent Tree {hud.unspentTalents > 0 ? `(${hud.unspentTalents})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'morphs'}
          className={`hb-tab-btn ${tab === 'morphs' ? 'is-active' : ''}`}
          onClick={() => setTab('morphs')}
        >
          Spell Morphs {waiting.length > 0 ? `(${waiting.length} to choose)` : hud.level < morphGroups[0].unlockLevel ? `(Lv ${morphGroups[0].unlockLevel})` : ''}
        </button>
      </div>

      <HelpTip topic={tab} />

      {tab === 'talents' ? (
        <div className="hb-talent-columns">
          {branches.map((meta) => {
            const nodes = classTalents
              .filter((t) => t.branch === meta.branch)
              .sort((a, b) => a.tier - b.tier);

            return (
              <div key={meta.branch} className="hb-talent-col">
                <div className="hb-branch-head" style={{ borderColor: meta.accent }}>
                  <strong style={{ color: meta.accent }}>{meta.title}</strong>
                  <span>{meta.subtitle}</span>
                </div>

                <div className="hb-branch-nodes">
                  {nodes.map((node) => {
                    const rank = hud.talents[node.id] ?? 0;
                    const unlocked = canAllocateTalent(node.id, hud, hud.talents);
                    const maxed = rank >= node.maxRank;
                    const lockReason = maxed ? null : getTalentLockReason(node.id, hud.level, hud.talents);

                    return (
                      <button
                        key={node.id}
                        type="button"
                        className={`hb-talent-node ${maxed ? 'is-maxed' : unlocked ? 'is-available' : 'is-locked'}`}
                        onClick={() => onAllocate(node.id)}
                        disabled={!unlocked}
                      >
                        <div className="hb-talent-node-top">
                          <img src={node.icon} alt="" className="hb-talent-icon" />
                          <div className="hb-talent-title-wrap">
                            <span className="hb-talent-name">
                              {node.tier === 4 ? '★ ' : ''}
                              {node.name}
                            </span>
                            <span className="hb-talent-rank">
                              {rank} / {node.maxRank}
                            </span>
                          </div>
                        </div>
                        <p className="hb-talent-desc">{node.summary(rank || 1)}</p>
                        {lockReason && <p className="hb-talent-lock">{lockReason}</p>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="hb-morph-list">
          {morphGroups.map((group) => {
            const unlocked = isMorphUnlocked(group, hud.level, hud.spellMorphs);
            const activeChoice = hud.spellMorphs[group.slot];
            return (
              <div key={group.slot} className={`hb-morph-group ${unlocked ? '' : 'is-locked'} ${unlocked && !activeChoice ? 'is-waiting' : ''}`}>
                <div className="hb-morph-head">
                  <strong>
                    [{group.hotkey}] {group.spellLabel}
                  </strong>
                  <span>{unlocked ? (activeChoice ? 'Free to swap' : '✦ Choose one') : `Unlocks at Level ${group.unlockLevel}`}</span>
                </div>
                <div className="hb-morph-options">
                  {group.options.map((opt) => {
                    const selected = activeChoice === opt.choice;
                    return (
                      <button
                        key={opt.choice}
                        type="button"
                        disabled={!unlocked}
                        className={`hb-morph-card ${selected ? 'is-selected' : ''}`}
                        onClick={() => onSelectMorph(group.slot, opt.choice)}
                      >
                        <strong>
                          {selected ? '✦ ' : ''}
                          {opt.name}
                        </strong>
                        <span>{opt.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
