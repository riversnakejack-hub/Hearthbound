import { getItemIcon } from '../data/gearPictures';
import { getFlask } from '../sim/flask';
import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { getActiveMorph } from '../sim/morphs';
import { getTalentsOnSpell } from '../sim/spellFacts';
import { toPaces } from '../sim/twists';
import { getSpellsForClass } from '../data/spells';
import { applyHasteToCooldown, getSpellRankSpec } from '../sim/combat';
import { getItemLook, getLookClass, isCollectible } from '../sim/relics';
import { evaluateItemUpgrade } from '../sim/stats';
import type { HeroHudSnapshot, SpellId, SpellMorphSlot } from '../sim/types';

interface ActionBarProps {
  hud: HeroHudSnapshot;
  onCast: (spellId: SpellId) => void;
  onTabTarget: () => void;
  onUseFlask: () => void;
  onInteract: () => void;
}

const ROMAN = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' } as const;

function formatCooldown(sec: number): string {
  if (sec >= 60) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }
  return sec >= 10 ? `${Math.ceil(sec)}` : sec >= 1 ? sec.toFixed(1) : '';
}

export function ActionBar({ hud, onCast, onTabTarget, onUseFlask, onInteract }: ActionBarProps) {
  const rank = hud.unlockedSpellRank;
  const haste = hud.stats.hastePct / 100;
  const spells = getSpellsForClass(hud.classId);
  const flask = getFlask(hud.flask);

  return (
    <footer className="hb-bottom-hud">
      {hud.recentLootBanner && (() => {
        const lootItem = hud.recentLootBanner.item;
        const equipped = hud.equipped[lootItem.slot];
        const up = equipped?.id !== lootItem.id ? evaluateItemUpgrade(lootItem, equipped, hud.classId, hud.equipped) : null;
        return (
          <div
            className={`hb-loot-toast rarity-${lootItem.rarity} ${getLookClass(lootItem)}`}
            style={{ borderColor: getItemLook(lootItem).color }}
          >
            <img src={getItemIcon(lootItem)} alt="" />
            <div>
              <strong style={{ color: getItemLook(lootItem).color }}>
                {lootItem.rarity === 'epic' ? '★ EPIC DROP: ' : isCollectible(lootItem) ? `✦ ${getItemLook(lootItem).label.toUpperCase()}: ` : ''}
                {lootItem.name}
                {up && up.verdict === 'upgrade' && (
                  <span className="hb-toast-up-tag">
                    {up.isEmptySlot ? '▲ NEW' : `▲ +${up.percentDelta}%`}
                  </span>
                )}
              </strong>
              <span>Item Lv {lootItem.itemLevel} · Press C to inspect</span>
            </div>
          </div>
        );
      })()}

      {hud.interactPrompt && (
        <button type="button" className="hb-interact-pill" onClick={onInteract}>
          <kbd>{hud.interactPrompt.keyLabel}</kbd>
          <strong>{hud.interactPrompt.title}</strong>
          <span>{hud.interactPrompt.subtitle}</span>
        </button>
      )}

      {hud.activeUltimate && (
        <div
          className="hb-ultimate-banner"
          style={{ borderColor: hud.activeUltimate.color }}
          role="status"
          aria-live="polite"
        >
          <span className="hb-ult-banner-title" style={{ color: hud.activeUltimate.color }}>
            ✦ {hud.activeUltimate.name.toUpperCase()} ACTIVE
          </span>
          <strong>{hud.activeUltimate.remainingSec.toFixed(1)}s</strong>
          <div className="hb-ult-banner-bar">
            <div
              className="hb-ult-banner-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.activeUltimate.remainingSec / hud.activeUltimate.totalSec) * 100))}%`,
                background: hud.activeUltimate.color,
              }}
            />
          </div>
        </div>
      )}

      {hud.statusMessage && <div className="hb-status-toast">{hud.statusMessage}</div>}
      {hud.combatWarning && <div className="hb-combat-warning" role="status">{hud.combatWarning}</div>}

      <div className="hb-action-bar" role="toolbar" aria-label="6-Spell Action Bar">
        <button
          type="button"
          className={`hb-flask-btn ${hud.flaskCharges === 0 ? 'is-empty' : hud.hp / hud.maxHp <= 0.35 ? 'is-urgent' : ''}`}
          onClick={onUseFlask}
          title={`Hearth Flask (Q): ${flask.name}. ${flask.text} One more for every ${flask.killsPerCharge} foes (${hud.flaskKillsTowardNext}/${flask.killsPerCharge}), or full again at the fire. The Flask Well at camp changes it.`}
        >
          <span className="hb-hotkey">Q</span>
          <span className="hb-flask-emoji">{flask.icon}</span>
          <span className="hb-flask-charges">
            {hud.flaskCharges}/{hud.flaskMaxCharges}
          </span>
        </button>
        {spells.map((spell) => {
          const spec = getSpellRankSpec(spell, rank);
          const morphSlot: SpellMorphSlot | null =
            spell.hotkey === '2' ? 'slot2' : spell.hotkey === '3' ? 'slot3' : spell.hotkey === '5' ? 'slot5' : spell.hotkey === '6' ? 'slot6' : null;
          const activeChoice = morphSlot ? getActiveMorph(hud.classId, morphSlot, hud.level, hud.spellMorphs) : undefined;
          const morphGroup = morphSlot
            ? SPELL_MORPHS_BY_CLASS[hud.classId].find((g) => g.slot === morphSlot)
            : undefined;
          const activeMorph = activeChoice ? morphGroup?.options.find((o) => o.choice === activeChoice) : undefined;
          const isUlt = Boolean(spell.isUltimate);
          const ultLocked = isUlt && hud.level < (spell.unlockLevel ?? 5);
          const isUltActive = hud.activeUltimate?.spellId === spell.id;
          const cdMult = morphSlot === 'slot5' && activeChoice === 'a' ? 0.78 : 1;
          const effectiveCd = isUlt ? spec.cooldownSec : applyHasteToCooldown(spec.cooldownSec * cdMult, haste);
          // Ultimates are off-GCD, so never mask [6] with the 0.85s GCD sweep!
          const cd = isUlt ? (hud.cooldowns[spell.id] ?? 0) : Math.max(hud.cooldowns[spell.id] ?? 0, hud.gcdRemaining);
          const maxCd = isUlt ? effectiveCd : Math.max(effectiveCd, hud.gcdTotal);
          const cdPct = cd > 0 ? Math.min(100, (cd / maxCd) * 100) : 0;
          const reach = hud.spellReach[spell.id] ?? spell;
          const isFar = reach.range > 0 && hud.target !== null && hud.target.distance > reach.range;
          const isProcEmpowered = hud.classProc.readySec > 0 && hud.classProc.empoweredSpells.includes(spell.id);
          const tipId = `spell-tip-${spell.id}`;
          const numbers = hud.spellNumbers[spell.id];
          const isHeal = spell.targetMode === 'self';
          const helpers = getTalentsOnSpell(spell.name, hud.talents);

          return (
            <div key={spell.id} className="hb-slot-wrap">
              <button
                type="button"
                className={`hb-spell-slot school-${spell.school} ${isUlt ? 'is-ultimate' : ''} ${isUltActive ? 'is-ult-active' : ''} ${ultLocked ? 'is-ult-locked' : ''} ${isFar ? 'is-far' : ''} ${isProcEmpowered ? 'is-proc-ready' : ''}`}
                onClick={() => onCast(spell.id)}
                aria-label={`${spell.name} Rank ${ROMAN[rank]}`}
                aria-describedby={tipId}
                {...({ interestfor: tipId } as Record<string, string>)}
              >
                <img src={spell.icon} alt="" className="hb-spell-icon" draggable={false} />
                <span className="hb-hotkey">{spell.hotkey}</span>
                <span className="hb-rank-pip">{isUlt ? (ultLocked ? '🔒5' : 'ULT') : ROMAN[rank]}</span>
                {cd > 0.04 && (
                  <span className="hb-cd-overlay" style={{ height: `${cdPct}%` }}>
                    {formatCooldown(cd)}
                  </span>
                )}
              </button>

              <div
                id={tipId}
                role="tooltip"
                className="hb-tooltip"
                {...({ popover: 'hint' } as Record<string, string>)}
              >
                <div className="hb-tip-head">
                  <strong>{spell.name}</strong>
                  <span className="hb-tip-rank">Rank {ROMAN[rank]}</span>
                </div>
                <div className="hb-tip-meta">
                  <span>
                    {[reach.range > 0 && `Reaches ${toPaces(reach.range)} paces`, reach.radius > 0 && `${reach.range > 0 ? 'hits' : 'Hits'} ${toPaces(reach.radius)} paces around`].filter(Boolean).join(' · ') || 'On yourself'}
                    {isFar && <em className="hb-tip-far"> · too far</em>}
                  </span>
                  <span>{effectiveCd.toFixed(1)}s cooldown</span>
                </div>
                <p className="hb-tip-desc">{spell.summary}</p>
                {numbers && !isUlt && (
                  <p className="hb-tip-num">
                    {isHeal ? `Gives back ${numbers.min}–${numbers.max} health` : `Hits for ${numbers.min}–${numbers.max}`}
                    {hud.stats.critPct > 0 && <em> · {hud.stats.critPct}% chance of a critical {isHeal ? 'heal' : 'hit'}</em>}
                  </p>
                )}
                {activeMorph && (
                  <p className="hb-tip-morph">
                    ✦ Morph: {activeMorph.name} — {activeMorph.description}
                  </p>
                )}
                {helpers.length > 0 && <p className="hb-tip-talents">✦ Your talents: {helpers.join(', ')}</p>}
                {rank < 5 && (
                  <p className="hb-tip-next">
                    Rank {ROMAN[(rank + 1) as 2 | 3 | 4 | 5]} at level {rank === 1 ? 3 : rank === 2 ? 6 : rank === 3 ? 12 : 24}
                    {numbers && !isUlt && numbers.nextPct > 0 ? `: ${numbers.nextPct}% stronger` : ''}.
                  </p>
                )}
              </div>
            </div>
          );
        })}

        <button type="button" className="hb-utility-btn" onClick={onTabTarget}>
          <span className="hb-hotkey">Tab</span>
          <span>Target</span>
        </button>

        <div
          className={`hb-hop-pip ${hud.hopCooldown > 0.04 ? 'is-recharging' : 'is-ready'}`}
          title="Hop / Dodge (Space): Clears slows and leaps over boss shockwaves & telegraphs."
          aria-label={hud.hopCooldown > 0.04 ? `Hop recharging ${hud.hopCooldown.toFixed(1)}s` : 'Hop ready (Space)'}
        >
          <span className="hb-hotkey">Space</span>
          <span>{hud.hopCooldown > 0.04 ? `${hud.hopCooldown.toFixed(1)}s` : 'Hop'}</span>
          {hud.hopCooldown > 0.04 && (
            <span
              className="hb-hop-fill"
              style={{ width: `${Math.min(100, (hud.hopCooldown / Math.max(0.1, hud.hopCooldownMax)) * 100)}%` }}
            />
          )}
        </div>
      </div>
    </footer>
  );
}
