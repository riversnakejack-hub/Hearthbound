import { ART_MANIFEST } from '../data/art-manifest';
import { FINALE_SCRIPTS, type FinaleLine } from '../data/finale';
import { BELL_TOLL_TIMES, LIGHT_SWEEP_TIMES } from '../sim/finale';
import { BOSS_MEDALS, formatFightTime } from '../sim/collection';
import type { ActEnding, HeroHudSnapshot } from '../sim/types';

interface FinaleOverlayProps {
  hud: HeroHudSnapshot;
  onContinue: () => void;
  onSkip: () => void;
  onChoose: (next: ActEnding) => void;
}

const SPEAKERS: Record<FinaleLine['speaker'], { name: string; art: string }> = {
  rowan: { name: 'Kettle-Keeper Rowan', art: ART_MANIFEST.sprites.npcCampfireElder },
  orin: { name: 'Tinker-Smith Orin', art: ART_MANIFEST.sprites.npcTinkerOrin },
};

/** An act's ending: letterbox, captions, a talk by the fire and the closing card. */
export function FinaleOverlay({ hud, onContinue, onSkip, onChoose }: FinaleOverlayProps) {
  const { finale } = hud;
  if (!finale?.locked) return null;
  const { beat } = finale;
  const { lines, captions, card: firstCard } = FINALE_SCRIPTS[finale.act];
  const card = finale.again ? { ...firstCard, ...firstCard.again } : firstCard;
  const line = lines[beat];
  const caption = captions[beat];
  const [mainChoice, ...otherChoices] = card.choices;

  return (
    <div
      className="hb-finale"
      role="dialog"
      aria-modal="true"
      aria-label={`Act ${finale.act} ending`}
      onClick={beat === 'card' ? undefined : onContinue}
      onContextMenu={(e) => e.preventDefault()}
    >
      {(beat === 'fade' || beat === 'lanterns') && <div key={`curtain-${beat}`} className={`hb-finale-curtain is-${beat}`} />}

      {beat === 'bell' &&
        BELL_TOLL_TIMES.map((t) => (
          <div key={t} className="hb-finale-toll" style={{ animationDelay: `${t}s` }} />
        ))}

      {beat === 'lighthouse' &&
        LIGHT_SWEEP_TIMES.map((t) => <div key={t} className="hb-finale-beam" style={{ animationDelay: `${t}s` }} />)}

      {beat !== 'card' && (
        <>
          <div className="hb-finale-bar is-top" />
          <div className="hb-finale-bar is-bottom" />
          <button
            type="button"
            className="hb-finale-skip"
            onClick={(e) => {
              e.stopPropagation();
              onSkip();
            }}
          >
            Skip <kbd>Esc</kbd>
          </button>
        </>
      )}

      {caption && (
        <p key={`caption-${beat}`} className="hb-finale-caption" aria-live="polite">
          {caption}
        </p>
      )}

      {line && (
        <div className="hb-finale-dialogue">
          <img src={SPEAKERS[line.speaker].art} alt="" />
          <div>
            <strong>{SPEAKERS[line.speaker].name}</strong>
            <p key={beat} aria-live="polite">
              {line.text}
            </p>
            <span className="hb-finale-hint">
              Continue <kbd>Space</kbd>
            </span>
          </div>
        </div>
      )}

      {beat === 'card' && (
        <div
          className="hb-finale-card-wrap"
          onKeyDown={(e) => {
            if (e.key !== 'Escape' || e.repeat || !card.choices.some((c) => c.id === 'stay')) return;
            e.stopPropagation();
            onChoose('stay');
          }}
        >
          <div className="hb-title-panel hb-finale-card">
            <div className="hb-title-crest">{card.crest}</div>
            <h1 className="hb-title-logo">{card.title}</h1>
            <dl className="hb-finale-stats">
              <div>
                <dt>{hud.name}</dt>
                <dd>Level {hud.level}</dd>
              </div>
              <div>
                <dt>Foes defeated</dt>
                <dd>{finale.totalKills}</dd>
              </div>
              <div>
                <dt>Chase Epics found</dt>
                <dd>
                  {finale.epicsFound} of {finale.epicsTotal}
                </dd>
              </div>
              {finale.win && (
                <div>
                  <dt>{finale.win.isBest ? 'New best time!' : 'The last fight'}</dt>
                  <dd>{formatFightTime(finale.win.sec)}</dd>
                </div>
              )}
            </dl>
            {finale.win && (
              <ul className="hb-finale-medals" aria-label="Medals for this boss">
                {BOSS_MEDALS.map((m) => {
                  const isWon = finale.win!.medals.includes(m.id);
                  return (
                    <li key={m.id} className={isWon ? 'is-won' : ''} title={m.task}>
                      {m.icon} {m.name}
                      <span>{isWon ? '✓' : m.task}</span>
                    </li>
                  );
                })}
              </ul>
            )}
            {!finale.again && (
              <p className="hb-finale-next">
                <span>{card.nextLabel}</span>
                <strong>{card.nextTitle}</strong>
              </p>
            )}
            <div className="hb-finale-choice">
              <button type="button" className="hb-continue-btn" autoFocus onClick={() => onChoose(mainChoice.id)}>
                {mainChoice.label}
              </button>
              {otherChoices.map((c) => (
                <button key={c.id} type="button" className="hb-finale-farm" onClick={() => onChoose(c.id)}>
                  {c.label}
                </button>
              ))}
            </div>
            {card.notReady && hud.level < card.notReady.level && <p className="hb-finale-farm-hint">{card.notReady.hint}</p>}
            <p className="hb-finale-farm-hint">{card.hint}</p>
          </div>
        </div>
      )}
    </div>
  );
}
