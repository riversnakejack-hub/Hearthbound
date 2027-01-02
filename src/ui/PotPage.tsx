import { useState } from 'react';
import { POT_RECIPE_MAP, POT_RECIPES, type PotThing } from '../data/potRecipes';
import type { CampAction } from '../sim/campActions';
import { countThing, describeGoods, getPantry, matchRecipe, nameThing } from '../sim/potRecipes';
import type { HeroHudSnapshot } from '../sim/types';

interface PotPageProps {
  hud: HeroHudSnapshot;
  onAction: (action: CampAction) => void;
}

/** Three things in the pot. If they belong together, something new comes out. If not, nothing is lost. */
export function PotPage({ hud, onAction }: PotPageProps) {
  const [inPot, setInPot] = useState<PotThing[]>([]);
  const found = hud.potRecipes;
  const pantry = getPantry(hud);
  const chosen = inPot.filter((t) => pantry.includes(t));
  const toggle = (t: PotThing) => setInPot(chosen.includes(t) ? chosen.filter((x) => x !== t) : chosen.length < 3 ? [...chosen, t] : chosen);
  const openActs = hud.act2Completed ? 3 : hud.act1Completed ? 2 : 1;
  const unsolved = POT_RECIPES.filter((r) => !found.includes(r.id) && r.act <= openActs);
  return (
    <div className="hb-upgrade-card hb-pot">
      <strong>
        🫕 The Old Pot ({found.length}/{POT_RECIPES.length} secrets)
      </strong>
      <p className="hb-camp-note">Put in three different things and stir. If they do not belong together, you get them back. When two of them do, the pot hums.</p>
      <div className="hb-pot-slots">
        {[0, 1, 2].map((i) => (
          <button key={i} type="button" className={chosen[i] ? 'is-full' : ''} disabled={!chosen[i]} onClick={() => chosen[i] && toggle(chosen[i])} aria-label={chosen[i] ? `Take out ${nameThing(chosen[i]).name}` : 'Empty place'}>
            {chosen[i] ? `${nameThing(chosen[i]).icon} ${nameThing(chosen[i]).name}` : '·'}
          </button>
        ))}
        <button
          type="button"
          className="hb-mini-btn hb-claim-btn"
          disabled={chosen.length < 3}
          onClick={() => {
            onAction({ kind: 'stir', things: chosen });
            if (matchRecipe(chosen)) setInPot([]);
          }}
        >
          Stir
        </button>
      </div>
      <div className="hb-placed-list">
        {pantry.length === 0 && <p className="hb-camp-note">The pantry is empty. Crops, fish, timber and sun-amber can all go in.</p>}
        {pantry.map((t) => (
          <button key={t} type="button" className={`hb-placed-chip ${chosen.includes(t) ? 'is-in-pot' : ''}`} aria-pressed={chosen.includes(t)} onClick={() => toggle(t)}>
            {nameThing(t).icon} {nameThing(t).name} ×{countThing(hud, t)}
          </button>
        ))}
      </div>
      {found.map((id) => {
        const r = POT_RECIPE_MAP[id];
        const canStir = r.things.every((t) => countThing(hud, t) > 0);
        return (
          <div key={id} className="hb-pot-line">
            <span>
              <b>
                {r.icon} {r.name}
              </b>
              <small>
                {r.things.map((t) => `${nameThing(t).icon} ${nameThing(t).name}`).join(' + ')} → {describeGoods(r.goods)}
              </small>
            </span>
            <button type="button" className="hb-mini-btn" disabled={!canStir} onClick={() => onAction({ kind: 'stir', things: [...r.things] })}>
              Stir
            </button>
          </div>
        );
      })}
      {unsolved.slice(0, 3).map((r) => (
        <p key={r.id} className="hb-pot-riddle">
          {r.riddle}
        </p>
      ))}
      {unsolved.length === 0 && found.length < POT_RECIPES.length && <p className="hb-camp-note">No more riddles here. The next act has its own.</p>}
    </div>
  );
}
