import { ART_MANIFEST } from '../data/art-manifest';
import { FINALE_CAPTIONS, FINALE_CARD, FINALE_ROWAN_LINES } from '../data/finale';
import { BELL_TOLL_TIMES } from '../sim/finale';
import type { Act1Ending, HeroHudSnapshot } from '../sim/types';

interface FinaleOverlayProps {
  hud: HeroHudSnapshot;
  onContinue: () => void;
  onSkip: () => void;
  onChoose: (next: Act1Ending) => void;
}

/** Act 1 ending overlay: letterbox, captions, Rowan's dialogue and the closing card. */
export function FinaleOverlay({ hud, onContinue, onSkip, onChoose }: FinaleOverlayProps) {
  const { finale } = hud;
  if (!finale?.locked) return null;
  const { beat } = finale;
  const line = FINALE_ROWAN_LINES[beat];
  const caption = FINALE_CAPTIONS[beat];

  return (
    <div
      className="hb-finale"
      role="dialog"
      aria-modal="true"
      aria-label="Act 1 ending"
      onClick={beat === 'card' ? undefined : onContinue}
      onContextMenu={(e) => e.preventDefault()}
    >
      {(beat === 'fade' || beat === 'lanterns') && <div key={`curtain-${beat}`} className={`hb-finale-curtain is-${beat}`} />}

      {beat === 'bell' &&
        BELL_TOLL_TIMES.map((t) => (
          <div key={t} className="hb-finale-toll" style={{ animationDelay: `${t}s` }} />
        ))}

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
          <img src={ART_MANIFEST.sprites.npcCampfireElder} alt="" />
          <div>
            <strong>Kettle-Keeper Rowan</strong>
            <p key={beat} aria-live="polite">
              {line}
            </p>
            <span className="hb-finale-hint">
              Continue <kbd>Space</kbd>
            </span>
          </div>
        </div>
      )}

      {beat === 'card' && (
        <div className="hb-finale-card-wrap">
          <div className="hb-title-panel hb-finale-card">
            <div className="hb-title-crest">{FINALE_CARD.crest}</div>
            <h1 className="hb-title-logo">{FINALE_CARD.title}</h1>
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
            </dl>
            <p className="hb-finale-next">
              <span>{FINALE_CARD.nextLabel}</span>
              <strong>{FINALE_CARD.nextTitle}</strong>
            </p>
            <div className="hb-finale-choice">
              <button type="button" className="hb-continue-btn" autoFocus onClick={() => onChoose('act2')}>
                {FINALE_CARD.continueButton}
              </button>
              <button type="button" className="hb-finale-farm" onClick={() => onChoose('farm')}>
                {FINALE_CARD.farmButton}
              </button>
            </div>
            {hud.level < FINALE_CARD.act2ReadyLevel && <p className="hb-finale-farm-hint">{FINALE_CARD.notReadyHint}</p>}
            <p className="hb-finale-farm-hint">{FINALE_CARD.farmHint}</p>
          </div>
        </div>
      )}
    </div>
  );
}
