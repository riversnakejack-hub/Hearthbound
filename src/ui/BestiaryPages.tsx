import { BOSS_MOVES, type BossMove } from '../data/bossMoves';
import { useState } from 'react';
import { ART_MANIFEST } from '../data/art-manifest';
import { BESTIARY_CHAPTERS, FOE_PAGES, type BestiaryChapterId, type FoePage } from '../data/bestiary';
import { DEEP_ELITES, NAMED_ELITES } from '../data/wilds';
import { getChapterProgress, getPageStage, knowsTip } from '../sim/bestiary';
import { BOSS_MEDALS, BOSS_PAGES, formatFightTime } from '../sim/collection';
import type { BossRecord, CodexState, MobKind } from '../sim/types';

const TIER_NAME = { cozy: 'Cozy', adventurer: 'Adventurer', heroic: 'Heroic' } as const;
const NAMED_FOES = [...NAMED_ELITES, ...Object.values(DEEP_ELITES)];

/** A page opens under its chapter, which may be past the bottom of the drawer. */
const showPage = (el: HTMLDivElement | null) => el?.scrollIntoView({ block: 'nearest' });

interface BestiaryPagesProps {
  codex: CodexState;
  onClaimChapter: (id: BestiaryChapterId) => void;
}

/** What is left to prove against a boss that is beaten already. */
function Medals({ record }: { record: BossRecord | undefined }) {
  return (
    <div className="hb-medals">
      {BOSS_MEDALS.map((m) => {
        const won = record?.medals.includes(m.id) ?? false;
        return (
          <span key={m.id} className={won ? 'is-won' : ''} title={m.task}>
            {m.icon} {won ? m.name : m.task}
          </span>
        );
      })}
      {record && (
        <span className="is-won">
          ⏱ {formatFightTime(record.sec)} on {TIER_NAME[record.tier]}
        </span>
      )}
    </div>
  );
}

function Moves({ moves }: { moves: readonly BossMove[] }) {
  return (
    <ul className="hb-boss-moves">
      {moves.map((m) => (
        <li key={m.name}>
          <strong>
            {m.name}
            {m.from && <em>{m.from === 'heroic' ? 'Heroic only' : 'Adventurer and up'}</em>}
          </strong>
          <span>{m.sign}</span>
          <span className="hb-boss-answer">{m.answer}</span>
        </li>
      ))}
    </ul>
  );
}

function OpenPage({ page, codex }: { page: FoePage; codex: CodexState }) {
  const stage = getPageStage(codex, page);
  const wins = codex.killsByKind[page.kind] ?? 0;
  const moves = BOSS_MOVES[page.kind];
  if (stage === 'unknown') {
    return (
      <div ref={showPage} className="hb-foe-open" aria-live="polite">
        <strong>A blank page</strong>
        <p>Where to look: {page.place}. {page.kind === 'lantern_thief' ? 'Catch it' : 'Fight it'} once to draw it.</p>
      </div>
    );
  }
  return (
    <div ref={showPage} className="hb-foe-open" aria-live="polite">
      <strong>{page.name}</strong>
      <span className="hb-foe-where">
        {page.place} · beaten {wins} time{wins === 1 ? '' : 's'}
      </span>
      <p className="hb-foe-lore">{page.lore}</p>
      {BOSS_PAGES.includes(page) && <Medals record={codex.bossBook?.[page.kind]} />}
      <p>
        <b>What it does</b> {page.does}
      </p>
      {knowsTip(codex, page) ? (
        <p className="hb-foe-tip">
          <b>How to beat it</b> {page.tip}
        </p>
      ) : (
        <p className="hb-foe-tip is-blank">
          {page.need === 1 ? 'Beat it once to work out how. Losing to it teaches you too.' : `Beat ${page.need - wins} more to work out how to handle it.`}
        </p>
      )}
      {moves && knowsTip(codex, page) && <Moves moves={moves} />}
    </div>
  );
}

export function BestiaryPages({ codex, onClaimChapter }: BestiaryPagesProps) {
  const [openKind, setOpenKind] = useState<MobKind | null>(null);
  const met = codex.namedElites ?? [];
  return (
    <div className="hb-hub-list">
      <p className="hb-camp-note">Fight a foe to draw it. Beat it often enough and its page is full. A full chapter is worth 🎗️ Keepsakes.</p>
      {BESTIARY_CHAPTERS.map((chapter) => {
        const progress = getChapterProgress(codex, chapter.id);
        const pages = FOE_PAGES.filter((p) => p.chapter === chapter.id);
        const open = pages.find((p) => p.kind === openKind);
        return (
          <section key={chapter.id} className="hb-foe-chapter">
            <header>
              <h3>{chapter.title}</h3>
              {progress.claimable ? (
                <button type="button" className="hb-mini-btn hb-claim-btn" onClick={() => onClaimChapter(chapter.id)}>
                  Claim 🎗️ {chapter.keepsakes}
                </button>
              ) : (
                <span>{progress.claimed ? '✓ Complete' : `${progress.full}/${progress.total} full · 🎗️ ${chapter.keepsakes}`}</span>
              )}
            </header>
            <div className="hb-foe-grid">
              {pages.map((page) => {
                const stage = getPageStage(codex, page);
                const name = stage === 'unknown' ? 'Unknown foe' : page.name;
                return (
                  <button
                    key={page.kind}
                    type="button"
                    className={`hb-foe-card is-${stage}`}
                    aria-expanded={openKind === page.kind}
                    aria-label={name}
                    title={name}
                    onClick={() => setOpenKind(openKind === page.kind ? null : page.kind)}
                  >
                    <img src={ART_MANIFEST.sprites[page.art]} alt="" draggable={false} loading="lazy" />
                    {stage === 'full' && <i aria-hidden="true">★</i>}
                    {codex.bossBook?.[page.kind] && <b aria-hidden="true">{BOSS_MEDALS.map((m) => (codex.bossBook?.[page.kind]?.medals.includes(m.id) ? '●' : '○'))}</b>}
                  </button>
                );
              })}
            </div>
            {open && <OpenPage key={open.kind} page={open} codex={codex} />}
          </section>
        );
      })}

      <section className="hb-foe-chapter">
        <header>
          <h3>Named Foes of the Wilds</h3>
          <span>
            {NAMED_FOES.filter((e) => met.includes(e.id)).length}/{NAMED_FOES.length} beaten
          </span>
        </header>
        {NAMED_FOES.filter((e) => met.includes(e.id)).map((elite) => (
          <div key={elite.id} className="hb-bestiary-row">
            <div className="hb-bestiary-head">
              <strong>★ {elite.name}</strong>
              <span>Act {elite.act}</span>
            </div>
            <p>{elite.quip}</p>
          </div>
        ))}
        {met.length < NAMED_FOES.length && <p className="hb-camp-note">{met.length > 0 ? 'The others' : 'They'} roam somewhere new on every run.</p>}
      </section>
    </div>
  );
}
