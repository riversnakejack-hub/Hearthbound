import { CROSSES, GARDEN_TOOLS, NEXT_ORDER_SEC, ORDER_GIFTS, ORDER_LINES, ORDER_SLOTS } from '../data/garden';
import { FURNITURE_MAP, GARDEN_SEEDS, SEED_MAP } from '../data/housing';
import { VISITOR_MAP } from '../data/visitors';
import { canFillOrder, countGrownKinds, formatGrowTime, hasTool, isWildSeed } from '../sim/garden';
import type { HousingState } from '../sim/types';
import type { GardenAction } from '../sim/gardenActions';

interface PageProps {
  housing: HousingState;
  onAction: (action: GardenAction) => void;
}

/** What camp folk have pinned to the board in the garden. */
export function OrdersPage({ housing, onAction }: PageProps) {
  const orders = housing.orders ?? [];
  const done = housing.ordersDone ?? 0;
  const gift = ORDER_GIFTS.find((g) => done < g.at);
  const wait = ((housing.nextOrderAtMs ?? 0) - Date.now()) / 1000;
  return (
    <section className="hb-hub-list" aria-label="Garden Orders">
      <p className="hb-camp-note">Orders wait for as long as you need. Once one is gone, the next takes about {NEXT_ORDER_SEC / 60} minutes to arrive, also while you are away.</p>
      <div className="hb-upgrade-card">
        <div className="hb-plot-head">
          <strong>🎁 {gift ? FURNITURE_MAP[gift.piece].name : 'Every gift is yours'}</strong>
          <span>{gift ? `${done}/${gift.at} orders` : `${done} orders filled`}</span>
        </div>
        {gift && (
          <div className="hb-plot-bar">
            <div style={{ width: `${Math.round((done / gift.at) * 100)}%` }} />
          </div>
        )}
      </div>
      {orders.map((o) => {
        const crop = SEED_MAP[o.seedId];
        const held = Math.min(o.count, housing.harvests[o.seedId] ?? 0);
        const ready = canFillOrder(housing, o);
        return (
          <div key={o.id} className={`hb-upgrade-card ${ready ? 'is-maxed' : ''}`}>
            <div className="hb-upgrade-head">
              <span className="hb-upgrade-icon">{VISITOR_MAP[o.who].icon}</span>
              <div className="hb-upgrade-info">
                <strong>{VISITOR_MAP[o.who].name}</strong>
                <span className="hb-upgrade-rank">{ORDER_LINES[o.who][o.line]}</span>
              </div>
            </div>
            <span className="hb-recipe">
              <em className={ready ? 'is-held' : ''}>
                {crop.icon} {crop.cropName} {held}/{o.count}
              </em>
            </span>
            <div className="hb-bounty-foot">
              <span className="hb-camp-note">
                ✨ {o.dust} Dust{o.seed && ` · 2 ${SEED_MAP[o.seed].icon} ${SEED_MAP[o.seed].name}`}
              </span>
              <div className="hb-save-actions">
                <button type="button" className="hb-mini-btn" onClick={() => onAction({ kind: 'decline', orderId: o.id })} title="Take it down. Another one arrives later">
                  Not this one
                </button>
                <button type="button" className="hb-mini-btn hb-claim-btn" disabled={!ready} onClick={() => onAction({ kind: 'fill', orderId: o.id })}>
                  Hand over
                </button>
              </div>
            </div>
          </div>
        );
      })}
      {orders.length < ORDER_SLOTS && <p className="hb-camp-note">📋 {wait > 0 ? `The next order arrives in ${formatGrowTime(wait)}.` : 'A new order is waiting at the board in the garden.'}</p>}
    </section>
  );
}

export function GardenTools({ housing, dust, onAction }: PageProps & { dust: number }) {
  return (
    <>
      {GARDEN_TOOLS.filter((t) => !hasTool(housing, t.id)).map((t) => (
        <div key={t.id} className="hb-upgrade-card">
          <div className="hb-bounty-foot">
            <span className="hb-camp-note">
              {t.icon} <strong>{t.name}</strong> · {t.text}.
            </span>
            <button type="button" className="hb-mini-btn hb-claim-btn" disabled={dust < t.cost} onClick={() => onAction({ kind: 'tool', id: t.id })}>
              ✨ {t.cost}
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

/** Every crop there is, and a riddle for the ones that are not for sale. */
export function CropJournal({ housing }: { housing: HousingState }) {
  return (
    <details className="hb-upgrade-card hb-crop-journal">
      <summary>
        📖 <strong>Crop Journal</strong> ({countGrownKinds(housing)}/{GARDEN_SEEDS.length})
      </summary>
      <p className="hb-camp-note">Two different crops in beds that touch can leave seeds of a new one. Each try without luck makes the next one likelier.</p>
      {GARDEN_SEEDS.map((s) => {
        const grown = housing.grown?.[s.id] ?? 0;
        const cross = CROSSES.find((c) => c.gives === s.id);
        return (
          <div key={s.id} className={`hb-camp-row ${grown ? '' : 'is-unknown'}`}>
            <strong>
              {grown || !isWildSeed(s.id) ? s.icon : '❔'} {s.cropName}
            </strong>
            <span>{grown ? `Grown ${grown}×` : 'Not grown yet'}</span>
            <em>
              {isWildSeed(s.id) ? `${s.hint}.` : `Ripe in ${formatGrowTime(s.growSec)}.`}
              {cross && ` Or plant ${SEED_MAP[cross.from[0]].icon} beside ${grown ? SEED_MAP[cross.from[1]].icon : 'something else'}.`}
            </em>
          </div>
        );
      })}
    </details>
  );
}
