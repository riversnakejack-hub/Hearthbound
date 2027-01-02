import { FISH_MAP, MEAL_MAP, MEALS, RESIDENT_MAP } from '../data/camp';
import { GARDEN_RECIPES, GARDEN_RECIPE_MAP, LUNCHBOX_SIZE, SEED_MAP } from '../data/housing';
import type { HelpTopic } from '../data/help';
import { canCook, getStallKeyId, getStallPrice, getStallSaleId, STALL_KEY_PRICE } from '../sim/campLife';
import { canCookGardenRecipe } from '../sim/housing';
import type { FishId, GardenBuffId, HeartId, HeroHudSnapshot, HuntOffer, MealId, ResidentId, RodId, SeedId } from '../sim/types';
import { FisherPage } from './FisherPage';
import { HEARTS, MOST_HEARTS } from '../data/hearts';
import { HUNTER } from '../data/standing';
import { getHunterRank } from '../sim/standing';
import type { CampAction } from '../sim/campActions';
import { HelpTip } from './HelpTip';
import { ItemTooltip } from './ItemTooltip';

export interface ResidentActions {
  onCook: (mealId: MealId) => void;
  onCookGardenBuff: (buffId: GardenBuffId) => void;
  onPackGardenBuff: (buffId: GardenBuffId) => void;
  onTakeHunt: (mobId: string) => void;
  onBuyFromStall: (pick: number | 'key') => void;
  onBuyRod: (id: RodId) => void;
  onHoldRod: (id: RodId) => void;
  onBuyBait: () => void;
  onCampAction: (action: CampAction) => void;
}

const HELP_FOR: Record<ResidentId, HelpTopic> = { cook: 'meals', fisher: 'fishing', board: 'hunts', peddler: 'stall' };

/** The drawer for whoever moved into camp: the cook, the fisher, the peddler or the hunt board. */
export function ResidentPanel({ id, hud, onClose, ...actions }: { id: ResidentId; hud: HeroHudSnapshot; onClose: () => void } & ResidentActions) {
  const def = RESIDENT_MAP[id];
  return (
    <aside className="hb-drawer hb-drawer-right hb-housing-drawer" aria-label={def.name}>
      <div className="hb-drawer-head">
        <div>
          <h2>
            {def.icon} {def.name}
          </h2>
          <p className="hb-drawer-sub">
            {def.title} · <strong>✨ {hud.hearthDust} Dust</strong>
          </p>
        </div>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label={`Close ${def.name}`}>
          ✕
        </button>
      </div>
      <div className="hb-drawer-scroll">
        <blockquote className="hb-rowan-quote">{def.greetings[hud.runProgress.slain % def.greetings.length]}</blockquote>
        {id !== 'board' && <Hearts id={id} hud={hud} onGift={() => actions.onCampAction({ kind: 'gift', id })} />}
        <HelpTip topic={HELP_FOR[id]} />
        {id === 'cook' && <Kitchen hud={hud} onCook={actions.onCook} onCookGardenBuff={actions.onCookGardenBuff} onPackGardenBuff={actions.onPackGardenBuff} />}
        {id === 'fisher' && <FisherPage hud={hud} onBuyRod={actions.onBuyRod} onHoldRod={actions.onHoldRod} onBuyBait={actions.onBuyBait} />}
        {id === 'board' && <Hunts hud={hud} onTakeHunt={actions.onTakeHunt} />}
        {id === 'peddler' && <Stall hud={hud} onBuy={actions.onBuyFromStall} />}
      </div>
    </aside>
  );
}

/** Their favorite from the garden, and how well they know the hero by now. */
function Hearts({ id, hud, onGift }: { id: HeartId; hud: HeroHudSnapshot; onGift: () => void }) {
  const hearts = hud.camp.hearts[id] ?? 0;
  const crop = SEED_MAP[HEARTS[id].likes];
  const held = hud.housing.harvests[HEARTS[id].likes] ?? 0;
  const treated = hud.camp.treated.includes(id);
  const isBest = hearts >= MOST_HEARTS;
  return (
    <div className="hb-bounty-foot">
      <span className="hb-camp-note" title="Five gifts make a best friend, whose trips always go well">
        {'💛'.repeat(hearts)}
        {'🤍'.repeat(MOST_HEARTS - hearts)} {isBest ? 'Best friends' : `Loves ${crop.icon} ${crop.cropName} (you have ${held})`}
      </span>
      {!isBest && (
        <button type="button" className="hb-mini-btn hb-claim-btn" disabled={treated || held < 1} onClick={onGift}>
          {treated ? 'Again next run' : 'Give one'}
        </button>
      )}
    </div>
  );
}

function Kitchen({
  hud,
  onCook,
  onCookGardenBuff,
  onPackGardenBuff,
}: {
  hud: HeroHudSnapshot;
  onCook: ResidentActions['onCook'];
  onCookGardenBuff: ResidentActions['onCookGardenBuff'];
  onPackGardenBuff: ResidentActions['onPackGardenBuff'];
}) {
  const { camp, housing } = hud;
  const lunchbox = housing.lunchbox ?? [];
  return (
    <div className="hb-hub-list">
      <p className="hb-camp-note">
        {camp.meal ? (
          <>
            On the table: <strong>{MEAL_MAP[camp.meal].name}</strong> ({MEAL_MAP[camp.meal].effect})
          </>
        ) : (
          'Nothing on the table yet.'
        )}
        {!hud.residents.includes('fisher') && ` Fish? ${RESIDENT_MAP.fisher.missing}.`}
      </p>
      {MEALS.map((meal) => {
        const eaten = camp.meal === meal.id;
        return (
          <div key={meal.id} className={`hb-upgrade-card ${eaten ? 'is-maxed' : ''}`}>
            <div className="hb-upgrade-head">
              <span className="hb-upgrade-icon">{meal.icon}</span>
              <div className="hb-upgrade-info">
                <strong>{meal.name}</strong>
                <span className="hb-upgrade-rank">{meal.effect}</span>
              </div>
            </div>
            <div className="hb-bounty-foot">
              <span className="hb-recipe">
                {(Object.entries(meal.recipe) as Array<[FishId, number]>).map(([fish, n]) => {
                  const held = camp.fish[fish] ?? 0;
                  return (
                    <em key={fish} className={held >= n ? 'is-held' : ''}>
                      {FISH_MAP[fish].icon} {FISH_MAP[fish].name} {Math.min(held, n)}/{n}
                    </em>
                  );
                })}
              </span>
              <button type="button" className="hb-mini-btn hb-claim-btn" disabled={!canCook(meal.id, camp)} onClick={() => onCook(meal.id)}>
                {eaten ? 'Eaten' : 'Cook'}
              </button>
            </div>
          </div>
        );
      })}

      <h3 className="hb-camp-h">🌱 Garden Buff Dishes (Stacks with Fish Meals!)</h3>
      <p className="hb-camp-note">
        {housing.activeBuff ? (
          <>
            Active Garden Buff:{' '}
            <strong>
              {GARDEN_RECIPE_MAP[housing.activeBuff.id].icon} {GARDEN_RECIPE_MAP[housing.activeBuff.id].name}
            </strong>{' '}
            ({GARDEN_RECIPE_MAP[housing.activeBuff.id].effectText})
          </>
        ) : (
          'Grow crops in your Cottage Garden (🏡) and bring them to Hattie for 15–20m combat & XP buffs.'
        )}
      </p>
      {GARDEN_RECIPES.map((rec) => {
        const active = housing.activeBuff?.id === rec.id;
        return (
          <div key={rec.id} className={`hb-upgrade-card ${active ? 'is-maxed' : ''}`}>
            <div className="hb-upgrade-head">
              <span className="hb-upgrade-icon">{rec.icon}</span>
              <div className="hb-upgrade-info">
                <strong>{rec.name}</strong>
                <span className="hb-upgrade-rank">{rec.effectText}</span>
              </div>
            </div>
            <div className="hb-bounty-foot">
              <span className="hb-recipe">
                {(Object.entries(rec.recipe) as Array<[SeedId, number]>).map(([sid, n]) => {
                  const held = housing.harvests[sid] ?? 0;
                  return (
                    <em key={sid} className={held >= n ? 'is-held' : ''}>
                      {SEED_MAP[sid].icon} {SEED_MAP[sid].cropName} {Math.min(held, n)}/{n}
                    </em>
                  );
                })}
              </span>
              <div className="hb-save-actions">
                <button type="button" className="hb-mini-btn" disabled={!canCookGardenRecipe(rec.id, housing) || lunchbox.length >= LUNCHBOX_SIZE} onClick={() => onPackGardenBuff(rec.id)} title="Put it in the lunchbox and eat it later with F">
                  🍱 Pack
                </button>
                <button
                  type="button"
                  className="hb-mini-btn hb-claim-btn"
                  disabled={!canCookGardenRecipe(rec.id, housing)}
                  onClick={() => onCookGardenBuff(rec.id)}
                >
                  {active ? 'Refresh' : 'Cook Buff'}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Hunts({ hud, onTakeHunt }: { hud: HeroHudSnapshot; onTakeHunt: ResidentActions['onTakeHunt'] }) {
  const { offers, wanted, done } = hud.hunt;
  const reward = `✨ ${hud.hunt.dust} Dust · 🔑 a brass key`;
  const rank = getHunterRank(hud.camp.hunted);
  const pips = (
    <p className="hb-camp-note">
      🏹 Hunter rank {rank} of {HUNTER.ranks} · {hud.camp.hunted} beaten
      {rank < HUNTER.ranks ? `, ${(rank + 1) * HUNTER.perRank - hud.camp.hunted} more to the next` : ''}
    </p>
  );
  const card = (offer: HuntOffer, action: React.ReactNode) => (
    <div key={offer.id} className="hb-bounty-card">
      <div className="hb-bounty-top">
        <strong>★ {offer.name}</strong>
        <span>Lv {offer.level}</span>
      </div>
      <p className="hb-camp-note">
        {offer.where} · {offer.tricks}
      </p>
      <div className="hb-bounty-foot">
        <span>{reward}</span>
        {action}
      </div>
    </div>
  );
  if (done) return <p className="hb-camp-note">That one will not be back soon. Rowan has the next posters ready for your next New Run.</p>;
  if (wanted) return <div className="hb-hub-list">{card(wanted, <strong className="hb-gold-val">Wanted</strong>)}</div>;
  if (offers.length === 0) return <p className="hb-camp-note">No one left to hunt in this act. New posters come with your next New Run.</p>;
  return (
    <div className="hb-hub-list">
      {pips}
      {offers.map((offer) =>
        card(
          offer,
          <button type="button" className="hb-mini-btn hb-claim-btn" onClick={() => onTakeHunt(offer.id)}>
            Hunt this one
          </button>,
        ),
      )}
    </div>
  );
}

function Stall({ hud, onBuy }: { hud: HeroHudSnapshot; onBuy: ResidentActions['onBuyFromStall'] }) {
  const buyButton = (pick: number | 'key', saleId: string, price: number) => {
    const sold = hud.camp.bought.includes(saleId);
    return (
      <button type="button" className="hb-mini-btn hb-claim-btn" disabled={sold || hud.hearthDust < price} onClick={() => onBuy(pick)}>
        {sold ? 'Sold' : `Buy · ✨ ${price}`}
      </button>
    );
  };
  return (
    <div className="hb-hub-list">
      <div className="hb-bounty-card">
        <div className="hb-bounty-foot">
          <strong>🔑 Brass chest key</strong>
          {buyButton('key', getStallKeyId(hud.actNumber), STALL_KEY_PRICE)}
        </div>
      </div>
      {hud.peddlerWares.map((item, i) => (
        <div key={item.id} className="hb-stall-item">
          <ItemTooltip item={item} classId={hud.classId} equipped={hud.equipped} equippedInSlot={hud.equipped[item.slot]} />
          {buyButton(i, getStallSaleId(hud.actNumber, i), getStallPrice(item.itemLevel))}
        </div>
      ))}
    </div>
  );
}
