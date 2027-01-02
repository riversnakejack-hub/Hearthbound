import { getEpicIcon } from '../data/gearPictures';
import { BOSS_MOVES, type BossMove } from '../data/bossMoves';
import { useState } from 'react';
import { ART_MANIFEST } from '../data/art-manifest';
import { BESTIARY_CHAPTERS, FOE_PAGES, type BestiaryChapterId, type FoePage } from '../data/bestiary';
import { DEEP_ELITES, NAMED_ELITES } from '../data/wilds';
import { getChapterProgress, getPageStage, knowsTip } from '../sim/bestiary';
import { BOSS_MEDALS, BOSS_PAGES, formatFightTime } from '../sim/collection';
import type { Lair } from '../sim/lairs';
import type { AreaId, BossRecord, CodexState, MobKind, WorldTier } from '../sim/types';
import { EPIC_PAGES, getWinsLeft } from '../sim/powerBook';
import { MARKS_FULL } from '../data/powerBook';
import { SLOT_LABELS } from '../data/items';

const TIER_NAME = { cozy: 'Cozy', adventurer: 'Adventurer', heroic: 'Heroic' } as const;
const NAMED_FOES = [...NAMED_ELITES, ...Object.values(DEEP_ELITES)];

/** A page opens under its chapter, which may be past the bottom of the drawer. */
const showPage = (el: HTMLDivElement | null) => el?.scrollIntoView({ block: 'nearest' });

interface BestiaryPagesProps {
  codex: CodexState;
  onClaimChapter: (id: BestiaryChapterId) => void;
  /** How far the hero is toward choosing a boss's epic. */
  marks: Partial<Record<MobKind, number>>;
  worldTier: WorldTier;
  currentArea: AreaId;
  findLair: (kind: MobKind) => Lair | null;
  /** Opens the map with a pin in it, or keeps the pin for when the hero gets there. */
  onPinLair: (lair: Lair) => void;
}

/** The way to a boss, for a player who has met it and forgot the road. */
function LairButton({ kind, currentArea, findLair, onPinLair }: { kind: MobKind } & Pick<BestiaryPagesProps, 'currentArea' | 'findLair' | 'onPinLair'>) {
  const [isPinned, setPinned] = useState(false);
  const lair = findLair(kind);
  if (!lair) return null;
  if (isPinned) return <p className="hb-foe-pinned">📌 Pinned. You will see it on the map once you are outdoors in Act {lair.act}.</p>;
  return (
    <button
      type="button"
      className="hb-mini-btn"
      onClick={() => {
        onPinLair(lair);
        if (lair.area !== currentArea) setPinned(true);
      }}
    >
      🗺️ Show me where
    </button>
  );
}

/** What a boss can leave behind, and how soon the hero may simply choose. */
function BossEpics({ kind, codex, marks, worldTier }: { kind: MobKind } & Pick<BestiaryPagesProps, 'codex' | 'marks' | 'worldTier'>) {
  const epics = EPIC_PAGES.filter((p) => p.boss === kind).map((p) => p.epic);
  if (epics.length === 0) return null;
  const have = marks[kind] ?? 0;
  const wins = getWinsLeft(have, worldTier);
  return (
    <div className="hb-boss-epics">
      <b>What it guards</b>
      {epics.map((e) => {
        const isFound = codex.discoveredEpics.includes(e.name);
        return (
          <span key={e.key} className={isFound ? 'is-found' : ''} title={e.passiveText}>
            <img src={getEpicIcon(e)} alt={SLOT_LABELS[e.slot]} />
            {isFound ? '✓ ' : ''}
            {e.name}
          </span>
        );
      })}
      <div className="hb-power-bar" title={`${have} of ${MARKS_FULL}`}>
        <i style={{ width: `${Math.min(100, (have / MARKS_FULL) * 100)}%` }} />
        <span>{have >= MARKS_FULL ? 'Full: choose your epic in the Book of Powers (C)' : `${wins} more ${wins === 1 ? 'win' : 'wins'} without it, and you may choose`}</span>
      </div>
    </div>
  );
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

function Moves({ moves, fellTo }: { moves: readonly BossMove[]; fellTo: string | undefined }) {
  return (
    <ul className="hb-boss-moves">
      {moves.map((m) => (
        <li key={m.name} className={m.name === fellTo ? 'is-nemesis' : ''}>
          <strong>
            {m.name}
            {m.from && <em>{m.from === 'heroic' ? 'Heroic only' : 'Adventurer and up'}</em>}
            {m.name === fellTo && <b>Got you last time</b>}
          </strong>
          <span>{m.sign}</span>
          <span className="hb-boss-answer">{m.answer}</span>
        </li>
      ))}
    </ul>
  );
}

function OpenPage({ page, codex, marks, worldTier, ...lair }: { page: FoePage } & Omit<BestiaryPagesProps, 'onClaimChapter'>) {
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
      {BOSS_PAGES.includes(page) && <LairButton kind={page.kind} {...lair} />}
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
      <BossEpics kind={page.kind} codex={codex} marks={marks} worldTier={worldTier} />
      {moves && knowsTip(codex, page) && <Moves moves={moves} fellTo={codex.fellTo?.[page.kind]} />}
    </div>
  );
}

export function BestiaryPages({ codex, onClaimChapter, marks, worldTier, ...lair }: BestiaryPagesProps) {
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
            {open && <OpenPage key={open.kind} page={open} codex={codex} marks={marks} worldTier={worldTier} {...lair} />}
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
