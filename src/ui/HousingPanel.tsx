import { useState } from 'react';
import {
  FURNITURE_CATALOG,
  FURNITURE_MAP,
  GARDEN_RECIPES,
  GARDEN_RECIPE_MAP,
  GARDEN_SEEDS,
  MAX_PLACED_FURNITURE,
  SEED_MAP,
} from '../data/housing';
import { canCookGardenRecipe, countReadyGardenPlots, getPlotProgress } from '../sim/housing';
import type { FurnitureId, GardenBuffId, HeroHudSnapshot, SeedId } from '../sim/types';

export interface HousingPanelProps {
  hud: HeroHudSnapshot;
  initialTab?: 'decorate' | 'garden' | 'cook';
  onClose: () => void;
  onBuyFurniture: (id: FurnitureId) => void;
  onSelectPlaceFurniture: (id: FurnitureId | null) => void;
  onPlaceAtHero: (id: FurnitureId) => void;
  onRemovePlaced: (uid: string) => void;
  onClearPlaced: () => void;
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
  initialTab = 'decorate',
  onClose,
  onBuyFurniture,
  onSelectPlaceFurniture,
  onPlaceAtHero,
  onRemovePlaced,
  onClearPlaced,
  onBuySeeds,
  onPlantPlot,
  onWaterPlot,
  onHarvestPlot,
  onHarvestAll,
  onCookGardenBuff,
  onEnterCottage,
  onExitCottage,
}: HousingPanelProps) {
  const [tab, setTab] = useState<'decorate' | 'garden' | 'cook'>(initialTab);
  const [selectedSeed, setSelectedSeed] = useState<SeedId>('sunpetal');
  const { housing } = hud;
  const inCottage = hud.currentArea === 'player_cottage';
  const ownedSet = new Set(housing.ownedFurniture);
  const readyCount = countReadyGardenPlots(housing);

  return (
    <aside className="hb-drawer hb-drawer-right hb-housing-drawer" aria-label="Hearthside Cottage & Garden">
      <div className="hb-drawer-head">
        <div>
          <h2>🏡 Hearthside Cottage &amp; Garden</h2>
          <p className="hb-drawer-sub">
            ✨ <strong>{hud.hearthDust} Dust</strong> · {housing.placed.length}/{MAX_PLACED_FURNITURE} Placed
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

      <div className="hb-tab-strip hb-tab-three" role="tablist" aria-label="Cottage Sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'decorate'}
          className={`hb-tab-btn ${tab === 'decorate' ? 'is-active' : ''}`}
          onClick={() => setTab('decorate')}
        >
          🪑 Decorate
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'garden'}
          className={`hb-tab-btn ${tab === 'garden' ? 'is-active' : ''}`}
          onClick={() => setTab('garden')}
        >
          🌱 Garden{readyCount > 0 ? ` (${readyCount})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cook'}
          className={`hb-tab-btn ${tab === 'cook' ? 'is-active' : ''}`}
          onClick={() => setTab('cook')}
        >
          🍲 Cook Buffs
        </button>
      </div>

      <div className="hb-drawer-scroll">
        {tab === 'decorate' && (
          <section className="hb-hub-list" aria-label="Cottage Furniture">
            {hud.placingFurnitureId && (
              <div className="hb-cottage-banner">
                <span>
                  Placing <strong>{FURNITURE_MAP[hud.placingFurnitureId].name}</strong> — click anywhere on the cottage floor!
                </span>
                <button type="button" className="hb-mini-btn" onClick={() => onSelectPlaceFurniture(null)}>
                  Cancel
                </button>
              </div>
            )}

            <p className="hb-camp-note">
              {inCottage
                ? 'Select any owned piece and click anywhere on the wooden floor to decorate freely, or click an existing piece to pick it up.'
                : 'Enter your cottage to place furniture freely on the floor, or unlock new pieces below.'}
            </p>

            {FURNITURE_CATALOG.map((item) => {
              const owned = ownedSet.has(item.id);
              const placing = hud.placingFurnitureId === item.id;
              const lockedByAct =
                (item.unlockAct === 1 && !hud.act1Completed) || (item.unlockAct === 2 && !hud.act2Completed);
              return (
                <div key={item.id} className={`hb-upgrade-card ${placing ? 'is-maxed' : ''}`}>
                  <div className="hb-upgrade-head">
                    <span className="hb-upgrade-icon">{item.icon}</span>
                    <div className="hb-upgrade-info">
                      <strong>{item.name}</strong>
                      <span className="hb-upgrade-rank">{item.description}</span>
                    </div>
                  </div>
                  <div className="hb-bounty-foot">
                    <span className="hb-camp-note">
                      {owned
                        ? 'Owned'
                        : lockedByAct
                          ? `🔒 Beat Act ${item.unlockAct} Boss`
                          : item.dustCost === 0
                            ? 'Free Trophy'
                            : `✨ ${item.dustCost} Dust`}
                    </span>
                    <div className="hb-save-actions">
                      {owned ? (
                        <>
                          {inCottage && (
                            <button
                              type="button"
                              className={`hb-mini-btn ${placing ? 'is-play' : ''}`}
                              onClick={() => onSelectPlaceFurniture(placing ? null : item.id)}
                            >
                              {placing ? '✓ Placing…' : 'Click Floor'}
                            </button>
                          )}
                          <button type="button" className="hb-mini-btn is-play" onClick={() => onPlaceAtHero(item.id)}>
                            + Place
                          </button>
                        </>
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
                </div>
              );
            })}

            {housing.placed.length > 0 && (
              <div className="hb-rowan-section">
                <div className="hb-bag-head">
                  <strong>Placed Pieces ({housing.placed.length})</strong>
                  <button type="button" className="hb-mini-btn" onClick={onClearPlaced}>
                    Store All
                  </button>
                </div>
                <div className="hb-placed-list">
                  {housing.placed.map((p) => (
                    <div key={p.uid} className="hb-placed-chip">
                      <span>
                        {FURNITURE_MAP[p.furnitureId].icon} {FURNITURE_MAP[p.furnitureId].name}
                      </span>
                      <button
                        type="button"
                        className="hb-mini-btn"
                        title="Store back in inventory"
                        onClick={() => onRemovePlaced(p.uid)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
              {GARDEN_SEEDS.map((seed) => {
                const count = housing.seeds[seed.id] ?? 0;
                return (
                  <div key={seed.id} className={`hb-seed-card ${selectedSeed === seed.id ? 'is-selected' : ''}`}>
                    <button
                      type="button"
                      className="hb-seed-select"
                      onClick={() => setSelectedSeed(seed.id)}
                      title={seed.hint}
                    >
                      <strong>
                        {seed.icon} {seed.cropName}
                      </strong>
                      <span>
                        {count} seed{count === 1 ? '' : 's'} · {seed.growSec}s
                      </span>
                    </button>
                    <button
                      type="button"
                      className="hb-mini-btn"
                      disabled={hud.hearthDust < seed.dustCost * 2}
                      onClick={() => onBuySeeds(seed.id)}
                      title={`Buy 2× ${seed.name} for ${seed.dustCost * 2} Dust`}
                    >
                      +2 (✨{seed.dustCost * 2})
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="hb-garden-grid">
              {housing.plots.map((plot) => {
                const seed = plot.seedId ? SEED_MAP[plot.seedId] : null;
                const prog = getPlotProgress(plot);
                return (
                  <div key={plot.index} className={`hb-plot-card ${prog.ready ? 'is-ready' : ''}`}>
                    <div className="hb-plot-head">
                      <strong>Bed {plot.index + 1}</strong>
                      <span>
                        {!seed ? 'Empty Soil' : prog.ready ? '✨ Ready!' : `${Math.ceil(prog.remainingSec)}s`}
                      </span>
                    </div>
                    {seed ? (
                      <>
                        <div className="hb-plot-crop">
                          {seed.icon} {seed.cropName}
                          {plot.watered && ' 💧'}
                        </div>
                        <div className="hb-plot-bar">
                          <div style={{ width: `${Math.round(prog.progress * 100)}%` }} />
                        </div>
                        <div className="hb-save-actions">
                          {prog.ready ? (
                            <button type="button" className="hb-mini-btn is-play" onClick={() => onHarvestPlot(plot.index)}>
                              🧺 Harvest (+{seed.yieldCount})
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
              {GARDEN_SEEDS.map((s) => (
                <span key={s.id}>
                  {s.icon} {s.cropName}: {housing.harvests[s.id] ?? 0}
                </span>
              ))}
            </div>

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
              );
            })}
          </section>
        )}
      </div>
    </aside>
  );
}
