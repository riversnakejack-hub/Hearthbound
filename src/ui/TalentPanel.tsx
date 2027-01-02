import { useState } from 'react';
import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { BRANCHES_BY_CLASS, getTalentsForClass } from '../data/talents';
import { getTalentIcon } from '../data/talentIcons';
import { canAllocateTalent, getNextTalentPointLevel, getTalentLockReason } from '../sim/talents';
import { getWaitingMorphs, isMorphUnlocked } from '../sim/morphs';
import { toPaces } from '../sim/twists';
import { STARTER_BUILDS } from '../data/starterBuilds';
import type { ChangeLine } from '../sim/spellFacts';
import { HelpTip } from './HelpTip';
import type { HeroHudSnapshot, SpellMorphChoice, SpellMorphSlot, TalentId } from '../sim/types';

const TIERS = [1, 2, 3, 4, 5] as const;
const MARKS: Partial<Record<number, string>> = { 4: '★', 5: '✺' };
const SPELL_RANKS = ['I', 'II', 'III', 'IV', 'V'];

interface TalentPanelProps {
  hud: HeroHudSnapshot;
  onClose: () => void;
  onAllocate: (id: TalentId) => void;
  onResetTalents: () => void;
  onTakeBack: (id: TalentId) => void;
  onPreview: (id: TalentId) => ChangeLine[];
  onFollowBuild: (buildId: string) => void;
  onPreviewForm: (hotkey: string, choice: SpellMorphChoice) => { min: number; max: number; radius: number } | null;
  onSelectMorph: (slot: SpellMorphSlot, choice: SpellMorphChoice) => void;
}

export function TalentPanel({
  hud,
  onClose,
  onAllocate,
  onResetTalents,
  onTakeBack,
  onPreview,
  onFollowBuild,
  onPreviewForm,
  onSelectMorph,
}: TalentPanelProps) {
  const waiting = getWaitingMorphs(hud.classId, hud.level, hud.spellMorphs);
  // Straight to what there is to do
  const [tab, setTab] = useState<'talents' | 'morphs'>(waiting.length > 0 && hud.unspentTalents === 0 ? 'morphs' : 'talents');
  const branches = BRANCHES_BY_CLASS[hud.classId];
  const classTalents = getTalentsForClass(hud.classId);
  const morphGroups = SPELL_MORPHS_BY_CLASS[hud.classId];
  const [shownId, setShownId] = useState<TalentId | null>(null);
  // The first one that can be learned, until the player points at another
  const shown =
    classTalents.find((t) => t.id === shownId) ?? classTalents.find((t) => canAllocateTalent(t.id, hud, hud.talents)) ?? classTalents[0];
  const shownRank = hud.talents[shown.id] ?? 0;
  const changes = shownRank < shown.maxRank ? onPreview(shown.id) : [];
  const shownLock = shownRank >= shown.maxRank ? null : getTalentLockReason(shown.id, hud.level, hud.talents);

  return (
    <aside className="hb-drawer hb-drawer-right hb-drawer-talents" aria-label="Talents & Spell Morphs">
      <div className="hb-drawer-head">
        <div>
          <h2>{hud.name} Build</h2>
          <p className="hb-drawer-sub">
            Points: <strong className="hb-gold-val">{hud.unspentTalents}</strong> (next at Lv{' '}
            {getNextTalentPointLevel(hud.level)}) · Rank{' '}
            {SPELL_RANKS[hud.unlockedSpellRank - 1]} Spells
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
        <>
          {hud.unspentTalents > 0 && (
            <div className="hb-builds">
              <span>Would rather play? Spend {hud.unspentTalents === 1 ? 'the point' : `all ${hud.unspentTalents} points`} on a plan:</span>
              {STARTER_BUILDS[hud.classId].map((b) => (
                <button key={b.id} type="button" className="hb-mini-btn" onClick={() => onFollowBuild(b.id)}>
                  <strong>{b.name}</strong>
                  {b.text}
                </button>
              ))}
            </div>
          )}
          <div className="hb-talent-columns">
            {branches.map((meta) => (
              <div key={meta.branch} className="hb-talent-col">
                <div className="hb-branch-head" style={{ borderColor: meta.accent }}>
                  <strong style={{ color: meta.accent }}>{meta.title}</strong>
                  <span>{meta.subtitle}</span>
                </div>
                {TIERS.map((tier) => (
                  <div key={tier} className="hb-talent-row">
                    {classTalents
                      .filter((t) => t.branch === meta.branch && t.tier === tier)
                      .map((node) => {
                        const rank = hud.talents[node.id] ?? 0;
                        const open = canAllocateTalent(node.id, hud, hud.talents);
                        const state = rank >= node.maxRank ? 'is-maxed' : open ? 'is-available' : rank > 0 ? 'is-begun' : 'is-locked';
                        return (
                          <button
                            key={node.id}
                            type="button"
                            className={`hb-talent-node ${state} ${tier >= 4 ? 'is-big' : ''} ${shown.id === node.id ? 'is-shown' : ''} ${shown.requires === node.id ? 'is-needed' : ''}`}
                            aria-label={`${node.name} ${rank} / ${node.maxRank}`}
                            aria-disabled={!open}
                            onMouseEnter={() => setShownId(node.id)}
                            onFocus={() => setShownId(node.id)}
                            onClick={() => {
                              setShownId(node.id);
                              if (open) onAllocate(node.id);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setShownId(node.id);
                              if (rank > 0) onTakeBack(node.id);
                            }}
                          >
                            <img src={getTalentIcon(node)} alt="" className="hb-talent-icon" />
                            {MARKS[tier] && <i className="hb-talent-mark">{MARKS[tier]}</i>}
                            {(node.maxRank > 1 || rank > 0) && <span className="hb-talent-rank">{node.maxRank > 1 ? `${rank}/${node.maxRank}` : '✓'}</span>}
                          </button>
                        );
                      })}
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="hb-talent-detail" aria-live="polite">
            <strong>
              {MARKS[shown.tier] ? `${MARKS[shown.tier]} ` : ''}
              {shown.name}
              <em>
                {shownRank} / {shown.maxRank}
              </em>
            </strong>
            <p>{shown.summary(shownRank || 1)}</p>
            {shownRank > 0 && shownRank < shown.maxRank && <p className="hb-talent-next">Next: {shown.summary(shownRank + 1)}</p>}
            {changes.length > 0 && (
              <ul className="hb-changes" aria-label="What one more point does for you">
                {changes.map((c) => (
                  <li key={c.label}>
                    {c.label} {c.from} <b className={c.isBetter ? 'delta-up' : 'delta-down'}>→ {c.to}</b>
                  </li>
                ))}
              </ul>
            )}
            {shownLock ? (
              <p className="hb-talent-lock">{shownLock}</p>
            ) : shownRank < shown.maxRank ? (
              <p className="hb-talent-lock">{hud.unspentTalents > 0 ? 'Click to learn' : `Next point at level ${getNextTalentPointLevel(hud.level)}`}</p>
            ) : null}
            {shownRank > 0 && (
              <button type="button" className="hb-mini-btn" title="Free, any time. A right click on the talent does the same." onClick={() => onTakeBack(shown.id)}>
                − Take a point back
              </button>
            )}
          </div>
        </>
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
                    const facts = onPreviewForm(group.hotkey, opt.choice);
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
                        {facts && (
                          <em>
                            {facts.min}–{facts.max} a hit{facts.radius > 0 ? ` · ${toPaces(facts.radius)} paces` : ''}
                          </em>
                        )}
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
