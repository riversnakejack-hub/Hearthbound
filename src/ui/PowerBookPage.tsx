import { getEpicIcon } from '../data/gearPictures';
import { useState } from 'react';
import { findFoePage } from '../sim/bestiary';
import { RARITY_META, SLOT_LABELS } from '../data/items';
import { MARKS_FULL } from '../data/powerBook';
import { EPIC_PAGES, getEpicChoices, getEpicOfPower, getWinsLeft } from '../sim/powerBook';
import type { ActId, ChasePassiveId, HeroHudSnapshot, MobKind } from '../sim/types';

interface PowerBookPageProps {
  hud: HeroHudSnapshot;
  onWear: (id: ChasePassiveId | null) => void;
  onClaim: (boss: MobKind, key: string) => void;
}

const ACTS: readonly ActId[] = [1, 2, 3];
const plain = (text: string) => text.replace(/^Unique: /, '');

/** Every named epic: who has it, how close the hero is to choosing it, and its power once it was salvaged. */
export function PowerBookPage({ hud, onWear, onClaim }: PowerBookPageProps) {
  const [act, setAct] = useState<ActId>(hud.actNumber);
  const { known, worn, marks } = hud.powerBook;
  const onGear = new Set(Object.values(hud.equipped).flatMap((i) => (i?.passiveId ? [i.passiveId] : [])));
  const found = new Set(hud.codex.discoveredEpics);
  const wornEpic = worn ? getEpicOfPower(worn) : undefined;
  const full = (Object.keys(marks) as MobKind[]).filter((kind) => (marks[kind] ?? 0) >= MARKS_FULL);

  return (
    <section className="hb-power-book" aria-label="Epics and the Book of Powers">
      <p className="hb-camp-note">
        <strong>📖 Book of Powers.</strong> Salvage an epic and its power is yours for good. You can wear one power from the book on top of your gear.
      </p>
      <div className={`hb-power-worn ${wornEpic ? 'is-on' : ''}`}>
        {wornEpic ? (
          <>
            <span>
              <strong>{wornEpic.name}</strong>
              {onGear.has(wornEpic.passiveId) ? 'Your gear has this power already, so the book adds nothing. Pick another.' : plain(wornEpic.passiveText)}
            </span>
            <button type="button" className="hb-mini-btn" onClick={() => onWear(null)}>
              Take off
            </button>
          </>
        ) : (
          <span>{known.length > 0 ? 'No power worn. Pick one below.' : 'The book is still empty.'}</span>
        )}
      </div>

      {full.map((kind) => (
        <div key={kind} className="hb-power-claim">
          <strong>🏅 {findFoePage(kind)?.name ?? 'The boss'} gives in. Choose one:</strong>
          {getEpicChoices(kind).map((e) => (
            <button key={e.key} type="button" className="hb-power-pick" onClick={() => onClaim(kind, e.key)}>
              <img src={getEpicIcon(e)} alt={SLOT_LABELS[e.slot]} />
              <span>
                <b>{e.name}</b>
                {plain(e.passiveText)}
              </span>
            </button>
          ))}
        </div>
      ))}

      <div className="hb-wardrobe-slots" role="tablist" aria-label="Act">
        {ACTS.map((a) => (
          <button key={a} type="button" role="tab" aria-selected={act === a} className={`hb-mini-btn ${act === a ? 'is-active-slot' : ''}`} onClick={() => setAct(a)}>
            Act {a}
          </button>
        ))}
      </div>

      <div className="hb-power-list">
        {EPIC_PAGES.filter((p) => p.act === act).map(({ epic, boss }) => {
          const isKnown = known.includes(epic.passiveId);
          const have = boss ? (marks[boss] ?? 0) : 0;
          const wins = getWinsLeft(have, hud.worldTier);
          return (
            <div key={epic.key} className={`hb-power-row ${isKnown ? 'is-known' : ''}`}>
              <img src={getEpicIcon(epic)} alt={SLOT_LABELS[epic.slot]} />
              <div>
                <strong style={{ color: RARITY_META.epic.color }}>{epic.name}</strong>
                <p>{plain(epic.passiveText)}</p>
                <small>
                  {boss ? `From ${findFoePage(boss)?.name ?? 'a boss'}` : `From any foe in Act ${act}, seldom`}
                  {found.has(epic.name) ? ' · found before' : ''}
                </small>
                {boss && (
                  <div className="hb-power-bar" title={`${have} of ${MARKS_FULL}`}>
                    <i style={{ width: `${(have / MARKS_FULL) * 100}%` }} />
                    <span>{have >= MARKS_FULL ? 'Full: choose above' : `${wins} more ${wins === 1 ? 'win' : 'wins'} without it, and you may choose`}</span>
                  </div>
                )}
              </div>
              {isKnown && (
                <button type="button" className={`hb-mini-btn ${worn === epic.passiveId ? 'is-active-slot' : ''}`} onClick={() => onWear(worn === epic.passiveId ? null : epic.passiveId)}>
                  {worn === epic.passiveId ? 'Worn' : 'Wear'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
