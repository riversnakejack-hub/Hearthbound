import { FISH, FISHING_SPOTS, type FishDef } from '../data/camp';
import { BAIT, FISHING_RANKS, HAT, LEGENDS, MAX_FISHING_SKILL, RODS, WATER_LEVEL } from '../data/fishing';
import { getBitesLeft } from '../sim/campLife';
import { getRank, getReach, hasHat } from '../sim/fishing';
import { getFishingStep } from '../sim/homeSteps';
import { ACT_IDS, type ActId, type HeroHudSnapshot, type RodId } from '../sim/types';

interface FisherPageProps {
  hud: HeroHudSnapshot;
  onBuyRod: (id: RodId) => void;
  onHoldRod: (id: RodId) => void;
  onBuyBait: () => void;
}

const art = (name: string) => `/assets/fishing/${name}.svg`;
const ACT_WATER: Record<ActId, string> = { 1: 'Whispering Creek', 2: 'The Sunken Shallows', 3: 'The Amber Sea' };

/** Barnaby's drawer: how good the hero is, what to fish with, where they bite and everything caught so far. */
export function FisherPage({ hud, onBuyRod, onHoldRod, onBuyBait }: FisherPageProps) {
  const { camp, hearthDust } = hud;
  const { angler } = camp;
  const rank = getRank(angler.skill);
  const next = FISHING_RANKS.find((r) => r.from > angler.skill);
  const extra = getReach(angler) - angler.skill;
  const caught = FISH.filter((f) => camp.bestCm[f.id]).length;
  return (
    <div className="hb-hub-list">
      <section className="hb-angler">
        <div className="hb-angler-head">
          <strong>{rank.name}</strong>
          <span>
            Fishing {angler.skill}
            {extra > 0 && <em> +{extra}</em>} / {MAX_FISHING_SKILL}
          </span>
        </div>
        <div className="hb-bar hb-bar-xp" role="meter" aria-label="Fishing skill" aria-valuemin={1} aria-valuemax={MAX_FISHING_SKILL} aria-valuenow={angler.skill}>
          <div className="hb-bar-fill" style={{ width: `${(angler.skill / MAX_FISHING_SKILL) * 100}%` }} />
        </div>
        <p className="hb-camp-note">{next ? `At ${next.from} you are a ${next.name}.` : rank.line}</p>
      </section>

      <div className="hb-home-step">
        <span>🎣 {getFishingStep(angler, camp, hud.actNumber, hearthDust)}</span>
      </div>

      <h3 className="hb-camp-h">What you fish with</h3>
      {RODS.map((rod) => {
        const owned = angler.rods.includes(rod.id);
        const held = angler.rod === rod.id;
        const perks = [rod.bonus > 0 && `+${rod.bonus} skill`, rod.waitMult < 1 && `bites come ${Math.round((1 - rod.waitMult) * 100)}% sooner`].filter(Boolean).join(', ');
        return (
          <div key={rod.id} className={`hb-camp-row hb-gear-row ${held ? 'is-held' : ''}`}>
            <img src={art(rod.art)} alt="" />
            <div>
              <strong>{rod.name}</strong>
              <em>{perks || rod.line}</em>
            </div>
            {held ? (
              <span className="hb-gold-val">In hand</span>
            ) : owned ? (
              <button type="button" className="hb-mini-btn" onClick={() => onHoldRod(rod.id)}>
                Use
              </button>
            ) : angler.skill < rod.skill ? (
              <span>From skill {rod.skill}</span>
            ) : (
              <button type="button" className="hb-mini-btn hb-claim-btn" disabled={hearthDust < rod.price} onClick={() => onBuyRod(rod.id)}>
                Buy · ✨ {rod.price}
              </button>
            )}
          </div>
        );
      })}
      <div className="hb-camp-row hb-gear-row">
        <img src={art('fishing_bobber')} alt="" />
        <div>
          <strong>
            {BAIT.name} {angler.bait > 0 && `(${angler.bait} left)`}
          </strong>
          <em>Bites come sooner, and more of them are rare. {BAIT.casts} catches.</em>
        </div>
        <button type="button" className="hb-mini-btn hb-claim-btn" disabled={hearthDust < BAIT.price} onClick={onBuyBait}>
          Buy · ✨ {BAIT.price}
        </button>
      </div>
      <div className={`hb-camp-row hb-gear-row ${hasHat(angler) ? 'is-held' : 'is-unknown'}`}>
        <img src={art('fishing_hat')} alt="" />
        <div>
          <strong>Barnaby’s second-best hat</strong>
          <em>+{HAT.bonus} skill, always</em>
        </div>
        <span className={hasHat(angler) ? 'hb-gold-val' : ''}>{hasHat(angler) ? 'Yours' : `His gift at skill ${HAT.skill}`}</span>
      </div>

      <h3 className="hb-camp-h">Where they bite in Act {hud.actNumber}</h3>
      {FISHING_SPOTS.filter((s) => s.act === hud.actNumber).map((spot) => {
        const left = getBitesLeft(spot, camp, hud.campUpgrades.tackle_box);
        return (
          <div key={spot.id} className="hb-camp-row">
            <strong>{spot.name}</strong>
            <span>{left > 0 ? `${left} good catch${left > 1 ? 'es' : ''} left` : 'Only the usual fish until your next New Run'}</span>
          </div>
        );
      })}
      <p className="hb-camp-note">
        The light blue dots on your map. One of them is a shoal, and it wanders. Anywhere else, <strong>X</strong> casts a line into any water.
      </p>

      <h3 className="hb-camp-h">
        Your catch ({caught} of {FISH.length})
      </h3>
      {ACT_IDS.map((act) => (
        <section key={act} className="hb-fish-act">
          <header>
            <strong>{ACT_WATER[act]}</strong>
            <span>{WATER_LEVEL[act] > 1 ? `easy from skill ${WATER_LEVEL[act]}` : 'easy water'}</span>
          </header>
          <div className="hb-fish-grid">
            {FISH.filter((f) => f.act === act).map((fish) => (
              <FishCard key={fish.id} fish={fish} best={camp.bestCm[fish.id]} held={camp.fish[fish.id] ?? 0} canMeet={angler.skill >= LEGENDS[act].skill} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FishCard({ fish, best, held, canMeet }: { fish: FishDef; best: number | undefined; held: number; canMeet: boolean }) {
  const clue = fish.legend
    ? canMeet
      ? 'It has noticed you. Keep fishing.'
      : `Shows itself from skill ${LEGENDS[fish.act].skill}`
    : fish.when === 'night'
      ? 'Only bites at night'
      : fish.when === 'low tide'
        ? 'Only bites at low tide'
        : fish.when === 'high tide'
          ? 'Only while the water is high'
          : 'Not caught yet';
  return (
    <div className={`hb-fish-card ${best ? '' : 'is-unknown'} ${fish.legend ? 'is-legend' : ''}`}>
      <img src={art(fish.art)} alt="" />
      <strong>{best ? fish.name : '???'}</strong>
      <span>{best ? `${best} cm best · ${held} in the basket` : clue}</span>
      {best && <em>{fish.note}</em>}
    </div>
  );
}
