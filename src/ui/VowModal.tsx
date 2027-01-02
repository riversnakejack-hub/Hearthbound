import { useState } from 'react';
import { MOST_LANTERNS, PER_LANTERN, SHELF_GIFT, VOW_SHELF, VOWS, type VowId, type VowRanks } from '../data/vows';
import { countLanterns, describeVows } from '../sim/vows';
import type { ActId, HeroHudSnapshot } from '../sim/types';

interface VowModalProps {
  act: ActId;
  isAwake: boolean;
  vows: HeroHudSnapshot['vows'];
  onLight: (ranks: VowRanks) => void;
  onPutOut: () => void;
  onClose: () => void;
}

/** Choose how hard the next run of this act should be, and what it pays. */
export function VowModal({ act, isAwake, vows, onLight, onPutOut, onClose }: VowModalProps) {
  const burning = vows.lit[act] ?? {};
  const [ranks, setRanks] = useState<VowRanks>(burning);
  const lanterns = countLanterns(ranks);
  const best = vows.best[act] ?? 0;
  const isSame = VOWS.every((v) => (ranks[v.id] ?? 0) === (burning[v.id] ?? 0));
  const turn = (id: VowId, max: number) => setRanks({ ...ranks, [id]: ((ranks[id] ?? 0) + 1) % (max + 1) });

  return (
    <div className="hb-modal-backdrop" role="dialog" aria-modal="true" aria-label="The Vow Shrine" onClick={onClose}>
      <div className="hb-kettle-modal hb-vow-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hb-drawer-head">
          <div>
            <h2>🏮 The Vow Shrine</h2>
            <p className="hb-drawer-sub">
              {isAwake
                ? `Make Act ${act} harder on purpose, and it pays more. Your best here: ${best > 0 ? `${best} ${best === 1 ? 'lantern' : 'lanterns'}` : 'none yet'}.`
                : 'The lanterns are cold. They wake once you have finished the story of this act.'}
            </p>
          </div>
          <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close the Vow Shrine">
            ✕
          </button>
        </div>
        {isAwake && (
          <>
            <div className="hb-vow-body">
              <ul className="hb-vow-list">
                {VOWS.map((v) => {
                  const rank = ranks[v.id] ?? 0;
                  return (
                    <li key={v.id}>
                      <button type="button" className={rank > 0 ? 'is-lit' : ''} aria-pressed={rank > 0} onClick={() => turn(v.id, v.maxRank)}>
                        <span aria-hidden="true">{v.icon}</span>
                        <span>
                          <b>{v.name}</b>
                          <em>
                            {v.text}
                            {v.maxRank > 1 && rank > 1 ? ` (×${rank})` : ''}
                          </em>
                        </span>
                        <span className="hb-vow-pips" aria-label={`${rank} of ${v.maxRank}`}>
                          {Array.from({ length: v.maxRank }, (_, i) => (
                            <i key={i} className={i < rank ? 'is-lit' : ''} />
                          ))}
                          {v.lanterns > 1 && <small>counts {v.lanterns}</small>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="hb-vow-shelf">
                <h3>The challenge shelf</h3>
                <p>
                  In any act. Each pays 🎗️ {SHELF_GIFT.keepsakes} and ✨ {SHELF_GIFT.dust} once, and waits as long as you like.
                </p>
                {VOW_SHELF.map((s) => {
                  const isDone = vows.shelf.includes(s.id);
                  return (
                    <button key={s.id} type="button" className={isDone ? 'is-done' : ''} onClick={() => setRanks(s.vows)} title={describeVows(s.vows)}>
                      <b>
                        {isDone ? '✓' : '○'} {s.name} <small>🏮 {countLanterns(s.vows)}</small>
                      </b>
                      <em>{s.text}</em>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="hb-vow-foot">
              <p>
                <b>
                  🏮 {lanterns} of {MOST_LANTERNS}
                </b>
                {lanterns > 0
                  ? ` +${Math.round(lanterns * PER_LANTERN.magicFind * 100)}% Magic Find, +${Math.round(lanterns * PER_LANTERN.xp * 100)}% XP, and ✨ ${lanterns * PER_LANTERN.dust} when the act’s boss falls${lanterns > best ? `. A new best also pays 🎗️ ${1 + Math.floor(lanterns / 5)}` : ''}.`
                  : ' Pick a vow or two, or a challenge from the shelf.'}
              </p>
              <div>
                {countLanterns(burning) > 0 && (
                  <button type="button" className="hb-mini-btn" onClick={onPutOut}>
                    Put them all out
                  </button>
                )}
                <button type="button" className="hb-mini-btn is-primary" disabled={lanterns === 0 || isSame} onClick={() => onLight(ranks)}>
                  {isSame && lanterns > 0 ? 'Burning' : 'Light them and start a new run'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
