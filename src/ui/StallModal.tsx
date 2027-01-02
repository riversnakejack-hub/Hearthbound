import { getItemIcon } from '../data/gearPictures';
import { useEffect, useState } from 'react';
import { RARITY_META, SLOT_LABELS } from '../data/items';
import { ASKS, KILL_SPEEDS_SEC, STALL_SLOTS, type AskId } from '../data/stall';
import type { CampAction } from '../sim/campActions';
import { canSell, fitsWish, getPrice, getWish, getWishPrice, isSold } from '../sim/stall';
import type { GearItem, HeroHudSnapshot } from '../sim/types';

interface StallModalProps {
  stall: HeroHudSnapshot['stall'];
  bag: readonly GearItem[];
  lockedIds: readonly string[];
  onAct: (action: CampAction) => void;
  onClose: () => void;
}

const formatLeft = (ms: number): string => {
  const min = Math.ceil(ms / 60_000);
  if (min < 60) return `${min} min`;
  return min % 60 === 0 ? `${min / 60} h` : `${Math.floor(min / 60)} h ${min % 60} min`;
};

/** Spare gear goes out, Dust comes in, and now and then somebody asks for exactly one thing. */
export function StallModal({ stall, bag, lockedIds, onAct, onClose }: StallModalProps) {
  const [ask, setAsk] = useState<AskId>('fair');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const spare = bag.filter((i) => canSell(i) && !lockedIds.includes(i.id));
  const sold = stall.goods.filter((g) => isSold(g, now));
  const wish = getWish(stall);
  const fitting = spare.filter((i) => fitsWish(wish, i));
  const isFull = stall.goods.length >= STALL_SLOTS;
  const chosen = ASKS.find((a) => a.id === ask)!;

  return (
    <div className="hb-modal-backdrop" role="dialog" aria-modal="true" aria-label="Your Market Stall" onClick={onClose}>
      <div className="hb-kettle-modal hb-stall-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hb-drawer-head">
          <div>
            <h2>🪙 Your Market Stall</h2>
            <p className="hb-drawer-sub">Pays more than salvage, if you can wait. Every foe you beat brings a buyer {KILL_SPEEDS_SEC} seconds closer.</p>
          </div>
          <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Your Market Stall">
            ✕
          </button>
        </div>

        <div className="hb-stall-wish">
          <p>
            <b>{wish.who}</b> “{wish.asks}”
            <em>
              Looking for: {SLOT_LABELS[wish.slot]}, {wish.rarity === 'rare' ? 'Rare' : 'Uncommon or better'}
            </em>
          </p>
          {fitting.length === 0 ? (
            <small>Nothing in your bag fits. They will wait until your next New Run.</small>
          ) : (
            fitting.slice(0, 3).map((i) => (
              <button key={i.id} type="button" className="hb-mini-btn is-primary" onClick={() => onAct({ kind: 'stall_wish', itemId: i.id })}>
                Hand over {i.name} (Lv {i.itemLevel}) for ✨ {getWishPrice(i)} and a gift
              </button>
            ))
          )}
        </div>

        <div className="hb-stall-goods">
          {Array.from({ length: STALL_SLOTS }, (_, n) => {
            const good = stall.goods[n];
            if (!good) return <div key={`free-${n}`} className="is-free">A free hook</div>;
            const isPaid = isSold(good, now);
            return (
              <div key={good.item.id} className={isPaid ? 'is-sold' : ''}>
                <img src={getItemIcon(good.item)} alt="" />
                <b style={{ color: RARITY_META[good.item.rarity].color }}>{good.item.name}</b>
                <span>{isPaid ? `Sold for ✨ ${getPrice(good.item, good.ask)}` : `✨ ${getPrice(good.item, good.ask)} in ${formatLeft(good.soldAtMs - now)}`}</span>
                {!isPaid && (
                  <button type="button" className="hb-mini-btn" onClick={() => onAct({ kind: 'stall_back', itemId: good.item.id })}>
                    Take back
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {sold.length > 0 && (
          <button type="button" className="hb-mini-btn is-primary hb-stall-till" onClick={() => onAct({ kind: 'stall_collect' })}>
            Empty the till: ✨ {sold.reduce((sum, g) => sum + getPrice(g.item, g.ask), 0)}
          </button>
        )}

        <div className="hb-stall-asks" role="radiogroup" aria-label="How much to ask">
          {ASKS.map((a) => (
            <button key={a.id} type="button" role="radio" aria-checked={a.id === ask} className={a.id === ask ? 'is-selected' : ''} onClick={() => setAsk(a.id)}>
              {a.icon} {a.name}
              <small>about {formatLeft(a.minutes * 60_000)}</small>
            </button>
          ))}
        </div>
        <div className="hb-stall-bag">
          {spare.length === 0 && <p>Nothing to sell in your bag. Epics, set pieces and named rares are not for sale: they hold powers.</p>}
          {spare.map((i) => (
            <button key={i.id} type="button" disabled={isFull} title={isFull ? 'Every hook is taken' : `Ask ${getPrice(i, ask)} Dust`} onClick={() => onAct({ kind: 'stall_put', itemId: i.id, ask: chosen.id })}>
              <img src={i.icon} alt="" />
              <b style={{ color: RARITY_META[i.rarity].color }}>{i.name}</b>
              <span>
                Lv {i.itemLevel} {SLOT_LABELS[i.slot]}
              </span>
              <span>✨ {getPrice(i, ask)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
