import { useEffect, useState } from 'react';
import { DYES } from '../data/dyes';
import { HOLIDAYS, HOLIDAY_MAP } from '../data/holidays';
import { HOME_SETS } from '../data/homeSets';
import {
  FOUND_FURNITURE,
  FURNITURE_CATALOG,
  FURNITURE_MAP,
  GARDEN_RECIPES,
  GARDEN_RECIPE_MAP,
  GARDEN_SEEDS,
  HOME_COMPANIONS,
  ROOM_CATALOG,
  ROOM_MAP,
  LUNCHBOX_SIZE,
  MAX_PLACED_FLOOR,
  MAX_PLACED_WALL,
  SEED_MAP,
  SOIL_RANKS,
  type FurnitureDef,
} from '../data/housing';
import { VISITOR_MAP } from '../data/visitors';
import { describeMissing, getComfort, getSetProgress } from '../sim/comfort';
import { getHomeCompanions } from '../sim/cottageLife';
import { USE_NOTE } from '../sim/furnitureUse';
import { canTurn, countPlaced, getRoomOf } from '../sim/cottageRoom';
import { getHoliday } from '../sim/holidays';
import { canCookGardenRecipe, countFoundFurniture, countReadyGardenPlots, getMealSec, getPlotProgress, getRoomLock, hasRoom } from '../sim/housing';
import { countFillableOrders, formatGrowTime, getNextSeed, isWildSeed } from '../sim/garden';
import type { GardenAction } from '../sim/gardenActions';
import { describeWish } from '../sim/visitors';
import { CropJournal, GardenTools, OrdersPage } from './GardenPages';
import { FriendsPage, TripsPage } from './TripPages';
import { getTripWorld, type CampAction } from '../sim/campActions';
import { PotPage } from './PotPage';
import { countTripsHome } from '../sim/trips';
import { getHomeStep } from '../sim/homeSteps';
import type { BuiltRoomId, DyeId, FurnitureId, GardenBuffId, HeroHudSnapshot, HomeRoomId, SeedId } from '../sim/types';

type HousingTab = 'decorate' | 'dye' | 'garden' | 'orders' | 'cook' | 'rooms' | 'trips' | 'friends';

/** Opened from a garden bed or the board, the window starts on that page. */
const TAB_AT: Partial<Record<string, HousingTab>> = { garden_plot: 'garden', orders_board: 'orders', story_board: 'trips' };

const FILTERS = [
  { id: 'floor', label: '🪑 Floor' },
  { id: 'wall', label: '🖼️ Walls' },
  { id: 'holiday', label: '🎄 Holidays' },
  { id: 'found', label: '🏆 Finds' },
  { id: 'sets', label: '🧩 Sets' },
] as const;
type Filter = (typeof FILTERS)[number]['id'];

export interface HousingPanelProps {
  hud: HeroHudSnapshot;
  initialTab?: HousingTab;
  onClose: () => void;
  onBuyFurniture: (id: FurnitureId) => void;
  onSelectPlaceFurniture: (id: FurnitureId | null) => void;
  onPlaceAtHero: (id: FurnitureId) => void;
  onRemovePlaced: (uid: string) => void;
  onClearPlaced: () => void;
  onDyeFurniture: (uid: string, dyeId: DyeId | null) => void;
  /** Points the piece out in the cottage. */
  onMarkFurniture: (uid: string | null) => void;
  onFlipFurniture: (uid: string) => void;
  onTurnFurniture: (uid: string) => void;
  onAskDelete: (uid: string) => void;
  onBuildRoom: (id: BuiltRoomId) => void;
  onVisitRoom: (id: HomeRoomId) => void;
  onGardenAction: (action: GardenAction) => void;
  onCampAction: (action: CampAction) => void;
  onBuySoil: () => void;
  onPackGardenBuff: (buffId: GardenBuffId) => void;
  onEatPackedMeal: (index?: number) => void;
  onBuySeeds: (seedId: SeedId) => void;
  onPlantPlot: (plotIndex: number, seedId: SeedId) => void;
  onWaterPlot: (plotIndex: number) => void;
  onHarvestPlot: (plotIndex: number) => void;
  onHarvestAll: () => void;
  onCookGardenBuff: (buffId: GardenBuffId) => void;
  onEnterCottage: () => void;
  onExitCottage: () => void;
}

function fmtMins(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export function HousingPanel({
  hud,
  initialTab,
  onClose,
  onBuyFurniture,
  onSelectPlaceFurniture,
  onPlaceAtHero,
  onRemovePlaced,
  onClearPlaced,
  onDyeFurniture,
  onMarkFurniture,
  onFlipFurniture,
  onTurnFurniture,
  onAskDelete,
  onBuildRoom,
  onVisitRoom,
  onGardenAction,
  onCampAction,
  onBuySoil,
  onPackGardenBuff,
  onEatPackedMeal,
  onBuySeeds,
  onPlantPlot,
  onWaterPlot,
  onHarvestPlot,
  onHarvestAll,
  onCookGardenBuff,
  onEnterCottage,
  onExitCottage,
}: HousingPanelProps) {
  const [tab, setTab] = useState<HousingTab>(() => initialTab ?? TAB_AT[hud.interactPrompt?.kind ?? ''] ?? 'decorate');
  const [filter, setFilter] = useState<Filter>('floor');
  const [chosenUid, setChosenUid] = useState<string | null>(null);
  const { housing } = hud;
  const selectedSeed = housing.pickedSeed ?? getNextSeed(housing) ?? 'sunpetal';
  const inCottage = hud.currentArea === 'player_cottage';
  const ownedSet = new Set(housing.ownedFurniture);
  const readyCount = countReadyGardenPlots(housing);
  const fillable = countFillableOrders(housing);
  const tripsHome = countTripsHome(hud.trips, Date.now());
  const home = getHomeCompanions(hud);
  const step = getHomeStep(housing, hud.trips, getTripWorld(hud), hud.hearthDust, Date.now());
  const room = inCottage ? hud.cottageRoom : 'main';
  // Nothing stands out in the garden, so from there the main room is the one to arrange
  const furnished = room === 'garden' ? 'main' : room;
  const here = housing.placed.filter((p) => getRoomOf(p) === furnished);
  const count = countPlaced(housing.placed, furnished);
  const comfort = getComfort(housing);
  const holiday = getHoliday(new Date());
  const lunchbox = housing.lunchbox ?? [];
  const nextSoil = SOIL_RANKS[housing.soilRank ?? 0];
  const chosen = tab === 'dye' ? (here.find((p) => p.uid === chosenUid) ?? null) : null;
  const markedUid = chosen?.uid ?? null;

  useEffect(() => {
    onMarkFurniture(markedUid);
    return () => onMarkFurniture(null);
  }, [markedUid, inCottage, onMarkFurniture]);

  const renderRoomButton = (id: HomeRoomId) => {
    if (id !== 'main' && id !== 'garden' && !hasRoom(housing, id)) {
      const lock = getRoomLock(id, hud);
      if (lock) return <span>🔒 {lock}</span>;
      const { cost } = ROOM_MAP[id];
      return (
        <button type="button" className="hb-mini-btn hb-claim-btn" disabled={hud.hearthDust < cost} onClick={() => onBuildRoom(id)}>
          🔨 Build · ✨ {cost}
        </button>
      );
    }
    const { floor, wall } = countPlaced(housing.placed, id);
    return (
      <button type="button" className="hb-mini-btn" disabled={!inCottage || room === id} onClick={() => onVisitRoom(id)}>
        {inCottage && room === id ? 'You are here' : id === 'garden' ? 'Go' : `Go · ${floor + wall} ${floor + wall === 1 ? 'piece' : 'pieces'}`}
      </button>
    );
  };

  /** A piece in hand goes back first, or it would follow the mouse around on a tab that says nothing about it. */
  const changeTab = (next: HousingTab) => {
    if (hud.placingFurnitureId) onSelectPlaceFurniture(null);
    setTab(next);
  };

  const placeButtons = (id: FurnitureId) => {
    const placing = hud.placingFurnitureId === id;
    return (
      <>
        {inCottage && (
          <button type="button" className={`hb-mini-btn ${placing ? 'is-play' : ''}`} onClick={() => onSelectPlaceFurniture(placing ? null : id)}>
            {placing ? '✓ Placing…' : FURNITURE_MAP[id].wall ? 'Click Wall' : 'Click Floor'}
          </button>
        )}
        <button type="button" className="hb-mini-btn is-play" onClick={() => onPlaceAtHero(id)}>
          + Place
        </button>
      </>
    );
  };

  /** One card for every piece, however it comes into the house. */
  const card = (item: FurnitureDef) => {
    const owned = ownedSet.has(item.id);
    const elsewhere = item.find ? `${item.find.who} · ${item.find.where}` : item.holiday ? `In a ${HOLIDAY_MAP[item.holiday].gift}` : item.source;
    const lockedByAct = (item.unlockAct === 1 && !hud.act1Completed) || (item.unlockAct === 2 && !hud.act2Completed) || (item.unlockAct === 3 && !hud.act3Completed);
    const hidden = !owned && elsewhere !== undefined;
    return (
      <div key={item.id} className={`hb-upgrade-card ${hud.placingFurnitureId === item.id ? 'is-maxed' : ''} ${hidden ? 'hb-find-missing' : ''}`}>
        <div className="hb-upgrade-head">
          <span className="hb-upgrade-icon">{item.icon}</span>
          <div className="hb-upgrade-info">
            <strong>{hidden && item.find ? 'Not found yet' : item.name}</strong>
            <span className="hb-upgrade-rank">{hidden ? elsewhere : item.description}</span>
            {!hidden && item.use && <span className="hb-camp-note">{USE_NOTE[item.use.kind]}</span>}
          </div>
        </div>
        {!hidden && (
          <div className="hb-bounty-foot">
            <span className="hb-camp-note">
              {owned
                ? item.find
                  ? `From ${item.find.who}`
                  : 'Owned'
                : lockedByAct
                  ? `🔒 Beat Act ${item.unlockAct} Boss`
                  : item.dustCost === 0
                    ? 'Free Trophy'
                    : `✨ ${item.dustCost} Dust`}
            </span>
            <div className="hb-save-actions">
              {owned ? (
                placeButtons(item.id)
              ) : (
                <button
                  type="button"
                  className="hb-mini-btn hb-claim-btn"
                  disabled={lockedByAct || hud.hearthDust < item.dustCost}
                  onClick={() => onBuyFurniture(item.id)}
                >
                  {item.dustCost === 0 ? 'Claim Trophy' : `Craft · ✨ ${item.dustCost}`}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };
  const plain = (f: FurnitureDef) => !f.find && !f.holiday;

  return (
    <aside className="hb-drawer hb-drawer-right hb-housing-drawer" aria-label="Hearthside Cottage & Garden">
      <div className="hb-drawer-head">
        <div>
          <h2>🏡 Hearthside Cottage &amp; Garden</h2>
          <p className="hb-drawer-sub">
            ✨ <strong>{hud.hearthDust} Dust</strong> · {count.floor}/{MAX_PLACED_FLOOR} Placed · {count.wall}/{MAX_PLACED_WALL} on Walls
            {readyCount > 0 && <strong className="hb-gold-val"> · 🌾 {readyCount} Ready!</strong>}
          </p>
        </div>
        <button type="button" className="hb-close-btn" onClick={onClose} aria-label="Close Cottage Panel">
          ✕
        </button>
      </div>

      <div className="hb-cottage-nav-row">
        {inCottage ? (
          <button type="button" className="hb-mini-btn" onClick={onExitCottage}>
            🌲 Step Back Outside to Camp
          </button>
        ) : (
          <button type="button" className="hb-mini-btn is-play" onClick={onEnterCottage}>
            🏡 Visit Your Cottage Interior
          </button>
        )}
      </div>

      <div className="hb-home-step">
        <span>
          {step ? step.icon : '☕'} {step ? step.text : 'Everything at home is looked after. Sit down for a while.'}
        </span>
        {step && step.tab !== tab && (
          <button type="button" className="hb-mini-btn is-play" onClick={() => changeTab(step.tab)}>
            Show me
          </button>
        )}
      </div>

      {housing.visitor && (
        <div className="hb-cottage-banner">
          <span>
            {VISITOR_MAP[housing.visitor.who].icon} <strong>{VISITOR_MAP[housing.visitor.who].name}</strong> is visiting. {describeWish(housing.visitor.wish)}
          </span>
        </div>
      )}

      <div className="hb-tab-strip" role="tablist" aria-label="Cottage Sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'decorate'}
          className={`hb-tab-btn ${tab === 'decorate' ? 'is-active' : ''}`}
          onClick={() => changeTab('decorate')}
        >
          🪑 Decorate
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'dye'}
          className={`hb-tab-btn ${tab === 'dye' ? 'is-active' : ''}`}
          onClick={() => changeTab('dye')}
        >
          🎨 Arrange
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'garden'}
          className={`hb-tab-btn ${tab === 'garden' ? 'is-active' : ''}`}
          onClick={() => changeTab('garden')}
        >
          🌱 Garden{readyCount > 0 ? ` (${readyCount})` : ''}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'orders'} className={`hb-tab-btn ${tab === 'orders' ? 'is-active' : ''}`} onClick={() => changeTab('orders')}>
          📋 Orders{fillable > 0 ? ` (${fillable})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cook'}
          className={`hb-tab-btn ${tab === 'cook' ? 'is-active' : ''}`}
          onClick={() => changeTab('cook')}
        >
          🍲 Cook
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'rooms'}
          className={`hb-tab-btn ${tab === 'rooms' ? 'is-active' : ''}`}
          onClick={() => changeTab('rooms')}
        >
          🚪 Rooms
        </button>
        <button type="button" role="tab" aria-selected={tab === 'trips'} className={`hb-tab-btn ${tab === 'trips' ? 'is-active' : ''}`} onClick={() => changeTab('trips')}>
          🗺️ Trips{tripsHome > 0 ? ` (${tripsHome})` : ''}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'friends'} className={`hb-tab-btn ${tab === 'friends' ? 'is-active' : ''}`} onClick={() => changeTab('friends')}>
          🐾 Friends
        </button>
      </div>

      <div className="hb-drawer-scroll">
        {tab === 'decorate' && (
          <section className="hb-hub-list" aria-label="Cottage Furniture">
            <div className="hb-comfort" title="Every different piece in your house counts once. Comfort makes garden dishes last longer.">
              <div className="hb-plot-head">
                <strong>🛋️ {comfort.level.name} home</strong>
                <span>{comfort.level.mealBonus > 0 ? `Dishes last ${Math.round(comfort.level.mealBonus * 100)}% longer` : 'Put up different pieces to make dishes last longer'}</span>
              </div>
              <div className="hb-plot-bar">
                <div style={{ width: `${comfort.next ? Math.round((comfort.points / comfort.next.points) * 100) : 100}%` }} />
              </div>
              <span className="hb-camp-note">
                {comfort.next ? `${comfort.points}/${comfort.next.points} different pieces to ${comfort.next.name}` : `${comfort.points} different pieces. As cozy as it gets`}
              </span>
            </div>
            {hud.placingFurnitureId && (
              <div className="hb-cottage-banner">
                <span>
                  Placing <strong>{FURNITURE_MAP[hud.placingFurnitureId].name}</strong> — click the {FURNITURE_MAP[hud.placingFurnitureId].wall ? 'back wall' : 'floor'}. {canTurn(hud.placingFurnitureId) && 'Scroll turns it, '}R flips it, Shift lines it up.
                </span>
                <button type="button" className="hb-mini-btn" onClick={() => onSelectPlaceFurniture(null)}>
                  Cancel
                </button>
              </div>
            )}

            <p className="hb-camp-note">
              {inCottage
                ? 'Pick a piece, then click where it goes. Click one that is already there to pick it up again.'
                : 'Visit your cottage to put things exactly where you want them, or unlock new pieces below.'}
            </p>

            <div className="hb-filter-row" role="group" aria-label="Kinds of furniture">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" className={`hb-mini-btn ${filter === f.id ? 'is-play' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>

            {filter === 'floor' && FURNITURE_CATALOG.filter((f) => plain(f) && !f.wall).map(card)}
            {filter === 'wall' && FURNITURE_CATALOG.filter((f) => plain(f) && f.wall).map(card)}

            {filter === 'found' && (
              <>
                <strong className="hb-shelf-title">
                  Rare finds ({countFoundFurniture(housing)}/{FOUND_FURNITURE.length})
                </strong>
                <p className="hb-camp-note">Bosses carry one each. Every win that comes up empty makes the next one likelier.</p>
                {FOUND_FURNITURE.map(card)}
              </>
            )}

            {filter === 'holiday' &&
              [...HOLIDAYS]
                .sort((a, b) => Number(b.id === holiday?.id) - Number(a.id === holiday?.id))
                .map((h) => {
                  const pieces = FURNITURE_CATALOG.filter((f) => f.holiday === h.id);
                  return (
                    <div key={h.id} className="hb-hub-list">
                      <strong className="hb-shelf-title">
                        {h.icon} {h.name} ({pieces.filter((f) => ownedSet.has(f.id)).length}/{pieces.length})
                      </strong>
                      {h.id === holiday?.id ? (
                        <div className="hb-cottage-banner">
                          <span>
                            <strong>It is {h.name}!</strong> {h.greeting}
                          </span>
                        </div>
                      ) : (
                        <p className="hb-camp-note">Comes back every year: {h.when}.</p>
                      )}
                      {pieces.map(card)}
                    </div>
                  );
                })}

            {filter === 'sets' && (
              <>
                <p className="hb-camp-note">Have a whole set standing in the house at once and it earns you a deed with a title.</p>
                {HOME_SETS.map((set) => {
                  const { have, need } = getSetProgress(housing, set);
                  return (
                    <div key={set.id} className={`hb-upgrade-card ${have === need ? 'is-maxed' : ''}`}>
                      <div className="hb-plot-head">
                        <strong>
                          {set.icon} {set.name}
                        </strong>
                        <span>
                          {have}/{need}
                        </span>
                      </div>
                      <div className="hb-plot-bar">
                        <div style={{ width: `${Math.round((have / need) * 100)}%` }} />
                      </div>
                      <span className="hb-camp-note">{have === need ? 'Complete!' : `Still missing: ${describeMissing(housing, set).join(', ')}`}</span>
                    </div>
                  );
                })}
              </>
            )}
          </section>
        )}

        {tab === 'dye' && (
          <section className="hb-hub-list" aria-label="Arrange and Dye">
            <div className="hb-bag-head">
              <span className="hb-camp-note">Pick a piece to dye, turn or put away. It lights up in your cottage. R flips it, Delete gets rid of it.</span>
              {here.length > 0 && (
                <button type="button" className="hb-mini-btn" onClick={onClearPlaced}>
                  Store All Here
                </button>
              )}
            </div>
            <div className="hb-placed-list">
              {here.map((p) => {
                const dye = DYES.find((d) => d.id === p.dye);
                return (
                  <button
                    key={p.uid}
                    type="button"
                    className={`hb-placed-chip ${p.uid === markedUid ? 'is-selected' : ''}`}
                    aria-pressed={p.uid === markedUid}
                    onClick={() => setChosenUid(p.uid === markedUid ? null : p.uid)}
                  >
                    {dye && <i className="hb-dye-dot" style={{ background: dye.cssHex }} />}
                    {FURNITURE_MAP[p.furnitureId].icon} {FURNITURE_MAP[p.furnitureId].name}
                  </button>
                );
              })}
            </div>

            {chosen && (
              <div className="hb-upgrade-card">
                <div className="hb-bag-head">
                  <strong>{FURNITURE_MAP[chosen.furnitureId].name}</strong>
                  <div className="hb-save-actions">
                    <button type="button" className="hb-mini-btn" onClick={() => onFlipFurniture(chosen.uid)}>
                      ↔ Flip
                    </button>
                    {canTurn(chosen.furnitureId) && (
                      <button type="button" className="hb-mini-btn" onClick={() => onTurnFurniture(chosen.uid)}>
                        ⟳ Turn
                      </button>
                    )}
                    <button type="button" className="hb-mini-btn" onClick={() => onRemovePlaced(chosen.uid)}>
                      Put away
                    </button>
                    <button type="button" className="hb-mini-btn hb-delete-yes" onClick={() => onAskDelete(chosen.uid)}>
                      Delete
                    </button>
                  </div>
                </div>
                {FURNITURE_MAP[chosen.furnitureId].dyePart ? (
                  <>
                    <p className="hb-camp-note">Dyes the {FURNITURE_MAP[chosen.furnitureId].dyePart}. Free, and as often as you like.</p>
                    <div className="hb-dye-dots" role="group" aria-label="Furniture Dye">
                      <button type="button" className={`hb-mini-btn ${chosen.dye ? '' : 'is-play'}`} onClick={() => onDyeFurniture(chosen.uid, null)}>
                        Original
                      </button>
                      {DYES.map((dye) => {
                        const has = hud.dyes.unlocked.includes(dye.id);
                        return (
                          <button
                            key={dye.id}
                            type="button"
                            className={`hb-dye-orb hb-dye-pick ${chosen.dye === dye.id ? 'is-selected' : ''}`}
                            style={{ background: `linear-gradient(135deg, ${dye.cssHex}, ${dye.accentCss})` }}
                            disabled={!has}
                            aria-label={has ? dye.name : `${dye.name}, not found yet`}
                            aria-pressed={chosen.dye === dye.id}
                            title={has ? dye.name : `🔒 ${dye.name}: ${dye.sourceHint}`}
                            onClick={() => onDyeFurniture(chosen.uid, dye.id)}
                          />
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="hb-camp-note">This one keeps its own colors.</p>
                )}
              </div>
            )}

            <strong className="hb-shelf-title">Who lives here</strong>
            {HOME_COMPANIONS.map((c) => {
              const isHome = home.includes(c.id);
              return (
                <div key={c.id} className={`hb-upgrade-card ${isHome ? '' : 'hb-find-missing'}`}>
                  <div className="hb-upgrade-head">
                    <span className="hb-upgrade-icon">{c.icon}</span>
                    <div className="hb-upgrade-info">
                      <strong>{c.name}</strong>
                      <span className="hb-upgrade-rank">{isHome ? c.likes : c.missing}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {tab === 'garden' && (
          <section className="hb-hub-list" aria-label="Cottage Garden Plots">
            <div className="hb-bag-head">
              <span className="hb-camp-note">Crops grow in real time AND ripen 8s faster per wild foe defeated!</span>
              {readyCount > 0 && (
                <button type="button" className="hb-mini-btn is-play" onClick={onHarvestAll}>
                  🧺 Harvest All ({readyCount})
                </button>
              )}
            </div>

            <div className="hb-seed-pouch" role="group" aria-label="Seed Pouch">
              {GARDEN_SEEDS.filter((s) => !isWildSeed(s.id) || (housing.seeds[s.id] ?? 0) > 0).map((seed) => {
                const count = housing.seeds[seed.id] ?? 0;
                return (
                  <div key={seed.id} className={`hb-seed-card ${selectedSeed === seed.id ? 'is-selected' : ''}`}>
                    <button
                      type="button"
                      className="hb-seed-select"
                      onClick={() => onGardenAction({ kind: 'pick', seedId: seed.id })}
                      title={seed.hint}
                    >
                      <strong>
                        {seed.icon} {seed.cropName}
                      </strong>
                      <span>
                        {count} seed{count === 1 ? '' : 's'} · {formatGrowTime(seed.growSec)}
                      </span>
                    </button>
                    {!isWildSeed(seed.id) && (
                      <button
                        type="button"
                        className="hb-mini-btn"
                        disabled={hud.hearthDust < seed.dustCost * 2}
                        onClick={() => onBuySeeds(seed.id)}
                        title={`Buy 2× ${seed.name} for ${seed.dustCost * 2} Dust`}
                      >
                        +2 (✨{seed.dustCost * 2})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="hb-upgrade-card">
              <div className="hb-bounty-foot">
                <span className="hb-camp-note">
                  🪱 <strong>{housing.soilRank ? SOIL_RANKS[housing.soilRank - 1].name : 'Plain Soil'}</strong>
                  {nextSoil ? ` · Next: ${nextSoil.name}. ${nextSoil.text}.` : ' · The best there is.'}
                </span>
                {nextSoil && (
                  <button type="button" className="hb-mini-btn hb-claim-btn" disabled={hud.hearthDust < nextSoil.cost} onClick={onBuySoil}>
                    ✨ {nextSoil.cost}
                  </button>
                )}
              </div>
            </div>
            <GardenTools housing={housing} dust={hud.hearthDust} onAction={onGardenAction} />
            <CropJournal housing={housing} />
            <p className="hb-camp-note">✨ Some crops come up golden and make a dish last longer. The same crop in two beds side by side can grow into one giant.</p>

            <div className="hb-garden-grid">
              {housing.plots.map((plot) => {
                const seed = plot.seedId ? SEED_MAP[plot.seedId] : null;
                const prog = getPlotProgress(plot);
                return (
                  <div key={plot.index} className={`hb-plot-card ${prog.ready ? 'is-ready' : ''}`}>
                    <div className="hb-plot-head">
                      <strong>Bed {plot.index + 1}</strong>
                      <span>
                        {!seed ? 'Empty Soil' : prog.ready ? '✨ Ready!' : formatGrowTime(prog.remainingSec)}
                      </span>
                    </div>
                    {seed ? (
                      <>
                        <div className="hb-plot-crop">
                          {plot.giant && 'GIANT '}
                          {seed.icon} {seed.cropName}
                          {plot.watered && ' 💧'}
                        </div>
                        <div className="hb-plot-bar">
                          <div style={{ width: `${Math.round(prog.progress * 100)}%` }} />
                        </div>
                        <div className="hb-save-actions">
                          {prog.ready ? (
                            <button type="button" className="hb-mini-btn is-play" onClick={() => onHarvestPlot(plot.index)}>
                              🧺 Harvest
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="hb-mini-btn"
                              disabled={plot.watered}
                              onClick={() => onWaterPlot(plot.index)}
                            >
                              {plot.watered ? '💧 Watered' : '💧 Water (-25%)'}
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="hb-mini-btn hb-claim-btn"
                        disabled={(housing.seeds[selectedSeed] ?? 0) <= 0}
                        onClick={() => onPlantPlot(plot.index, selectedSeed)}
                      >
                        🌱 Plant {SEED_MAP[selectedSeed].icon} {SEED_MAP[selectedSeed].cropName}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'orders' && <OrdersPage housing={housing} onAction={onGardenAction} />}
        {tab === 'trips' && <TripsPage hud={hud} onAction={onCampAction} />}
        {tab === 'friends' && <FriendsPage hud={hud} onAction={onCampAction} />}

        {tab === 'cook' && (
          <section className="hb-hub-list" aria-label="Garden Buff Cooking">
            <p className="hb-camp-note">
              {housing.activeBuff ? (
                <>
                  Active Garden Buff:{' '}
                  <strong>
                    {GARDEN_RECIPE_MAP[housing.activeBuff.id].icon} {GARDEN_RECIPE_MAP[housing.activeBuff.id].name}
                  </strong>{' '}
                  ({GARDEN_RECIPE_MAP[housing.activeBuff.id].effectText} · {fmtMins(housing.activeBuff.remainingSec)} left)
                </>
              ) : (
                'Cook harvested garden crops here or at Hattie Crumb’s pot! Stacks with fish meals & blessings.'
              )}
            </p>

            <div className="hb-pouch" aria-label="Harvest Basket">
              {GARDEN_SEEDS.filter((s) => !isWildSeed(s.id) || (housing.grown?.[s.id] ?? 0) > 0).map((s) => (
                <span key={s.id}>
                  {s.icon} {s.cropName}: {housing.harvests[s.id] ?? 0}
                  {(housing.golden?.[s.id] ?? 0) > 0 && ` (✨${housing.golden![s.id]})`}
                </span>
              ))}
            </div>

            <div className="hb-upgrade-card">
              <strong>
                🍱 Lunchbox ({lunchbox.length}/{LUNCHBOX_SIZE})
              </strong>
              <p className="hb-camp-note">Pack a dish here and eat it out there with F. {lunchbox.length === 0 && 'Empty for now.'}</p>
              <div className="hb-placed-list">
                {lunchbox.map((meal, i) => (
                  <button key={`${meal.id}-${i}`} type="button" className="hb-placed-chip" onClick={() => onEatPackedMeal(i)} title="Eat it now">
                    {GARDEN_RECIPE_MAP[meal.id].icon} {GARDEN_RECIPE_MAP[meal.id].name}
                    {meal.golden && ' ✨'} · {Math.round(getMealSec(housing, meal) / 60)}m
                  </button>
                ))}
              </div>
            </div>

            <PotPage hud={hud} onAction={onCampAction} />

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
                      {(Object.entries(rec.recipe) as Array<[SeedId, number]>).map(([sid, need]) => {
                        const held = housing.harvests[sid] ?? 0;
                        return (
                          <em key={sid} className={held >= need ? 'is-held' : ''}>
                            {SEED_MAP[sid].icon} {SEED_MAP[sid].cropName} {Math.min(held, need)}/{need}
                          </em>
                        );
                      })}
                    </span>
                    <div className="hb-save-actions">
                      <button
                        type="button"
                        className="hb-mini-btn"
                        disabled={!canCookGardenRecipe(rec.id, housing) || lunchbox.length >= LUNCHBOX_SIZE}
                        onClick={() => onPackGardenBuff(rec.id)}
                      >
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
          </section>
        )}
        {tab === 'rooms' && (
          <section className="hb-hub-list" aria-label="Rooms of the House">
            <p className="hb-camp-note">Every room holds 40 pieces on the floor and 16 on its wall. Comfort and sets count the whole house.</p>
            <div className="hb-camp-row">
              <strong>🏡 Main Room</strong>
              {renderRoomButton('main')}
              <em>Hearth, front door and the way to the garden</em>
            </div>
            <div className="hb-camp-row">
              <strong>🌱 Garden</strong>
              {renderRoomButton('garden')}
              <em>Six beds and the orders board, out through the door on the right</em>
            </div>
            {ROOM_CATALOG.map((r) => (
              <div key={r.id} className={`hb-camp-row ${hasRoom(housing, r.id) ? '' : 'is-unknown'}`}>
                <strong>
                  {r.icon} {r.name}
                </strong>
                {renderRoomButton(r.id)}
                <em>{r.blurb}</em>
              </div>
            ))}
          </section>
        )}
      </div>
    </aside>
  );
}
