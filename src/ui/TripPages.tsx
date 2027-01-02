import { useState } from 'react';
import { HARBOR } from '../data/harbor';
import { FISH_MAP } from '../data/camp';
import { SEED_MAP } from '../data/housing';
import { PETS, TREATS_NEEDED } from '../data/pets';
import { SKILLS, SOUVENIRS, TRIP_DUST, TRIP_FOLK, TRIP_MAP, TRIP_MINUTES, TRIP_SLOTS, type TripDef } from '../data/trips';
import { getTripWorld, nameTreat, type CampAction } from '../sim/campActions';
import { getTripPace } from '../sim/harbor';
import { countRelatives } from '../sim/pets';
import { getTripFolk, getTripOffers, getTripSlots, isAway, isHome } from '../sim/trips';
import { formatGrowTime } from '../sim/garden';
import type { HeroHudSnapshot } from '../sim/types';

interface PageProps {
  hud: HeroHudSnapshot;
  onAction: (action: CampAction) => void;
}

const formatLength = (min: number): string => (min < 60 ? `${Math.round(min)} min` : `${Math.round(min / 6) / 10} h`);

function describeLikely(trip: TripDef): string {
  const [least, most] = TRIP_DUST[trip.length];
  return [
    `✨ ${least}–${most}`,
    trip.seeds && `${SEED_MAP[trip.seeds].icon} seeds`,
    trip.fish && `${FISH_MAP[trip.fish].icon} fish`,
    trip.timber && '🪵 timber',
    trip.amber && '🔶 amber',
    trip.bait && '🪱 bait',
    trip.key && '🗝️ maybe a key',
  ].filter(Boolean).join(' · ');
}

/** The story board: who is out, where the others could go, and what they once brought home. */
export function TripsPage({ hud, onAction }: PageProps) {
  const [openTrip, setOpenTrip] = useState<string | null>(null);
  const { trips } = hud;
  const world = getTripWorld(hud);
  const folk = getTripFolk(world);
  const now = Date.now();
  const slots = getTripSlots(trips.done);
  const isFull = trips.away.length >= slots;
  const nextSlot = TRIP_SLOTS.find((s) => s.from > trips.done);
  const pace = getTripPace(hud.harbor);

  if (folk.length === 0) {
    return (
      <section className="hb-hub-list" aria-label="Story Board">
        <p className="hb-camp-note">🗺️ An empty board and a box of pins. Once somebody moves into your camp, or you make a friend on the road, you can send them out into the world from here.</p>
      </section>
    );
  }
  return (
    <section className="hb-hub-list" aria-label="Story Board">
      <p className="hb-camp-note">
        Friends go out, and come home with things and stories, also while you are away. They wait for you as long as it takes, and their work at camp goes on. {trips.away.length}/{slots} on the road
        {nextSlot && ` · one more can go after ${nextSlot.from} trips (${trips.done} so far)`}.
      </p>

      {trips.away.map((run) => {
        const trip = TRIP_MAP[run.tripId];
        const who = TRIP_FOLK.find((f) => f.id === run.who)!;
        const home = isHome(run, now);
        const share = Math.min(1, Math.max(0, (now - run.startedMs) / Math.max(1, run.endsMs - run.startedMs)));
        return (
          <div key={run.id} className={`hb-upgrade-card ${home ? 'is-maxed' : ''}`}>
            <div className="hb-plot-head">
              <strong>
                {who.icon} {who.name}
              </strong>
              <span>
                {trip.icon} {trip.name}
              </span>
            </div>
            <div className="hb-plot-bar">
              <div style={{ width: `${Math.round(share * 100)}%` }} />
            </div>
            <div className="hb-bounty-foot">
              <span className="hb-camp-note">{home ? 'Back, and full of stories' : `Home in ${formatGrowTime((run.endsMs - now) / 1000)}`}</span>
              {home && (
                <button type="button" className="hb-mini-btn hb-claim-btn" onClick={() => onAction({ kind: 'welcome', runId: run.id })}>
                  Welcome home!
                </button>
              )}
            </div>
          </div>
        );
      })}

      {getTripOffers(trips, world).map((trip) => {
        const isOpen = openTrip === trip.id;
        const free = folk.filter((f) => !isAway(trips, f.id)).sort((a, b) => Number(b.skill === trip.skill) - Number(a.skill === trip.skill));
        return (
          <div key={trip.id} className="hb-upgrade-card">
            <div className="hb-upgrade-head">
              <span className="hb-upgrade-icon">{trip.icon}</span>
              <div className="hb-upgrade-info">
                <strong>{trip.name}</strong>
                <span className="hb-upgrade-rank">
                  ⏳ {formatLength(TRIP_MINUTES[trip.length] * pace)} · good for {SKILLS[trip.skill].icon} {SKILLS[trip.skill].name}
                </span>
                <span className="hb-camp-note">{describeLikely(trip)}</span>
              </div>
              <button type="button" className="hb-mini-btn is-play" disabled={isFull || free.length === 0} onClick={() => setOpenTrip(isOpen ? null : trip.id)} aria-expanded={isOpen}>
                {isFull ? 'Board is full' : isOpen ? 'Never mind' : 'Who goes?'}
              </button>
            </div>
            {isOpen && !isFull && (
              <div className="hb-trip-folk">
                {free.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`hb-mini-btn ${f.skill === trip.skill ? 'hb-claim-btn' : ''}`}
                    title={f.skill === trip.skill ? 'Just the right one. Comes home with plenty' : `Knows more about ${SKILLS[f.skill].name}`}
                    onClick={() => {
                      setOpenTrip(null);
                      onAction({ kind: 'send', tripId: trip.id, who: f.id });
                    }}
                  >
                    {f.icon} {f.name} {SKILLS[f.skill].icon}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      <div className="hb-upgrade-card">
        <div className="hb-plot-head">
          <strong>🎒 Souvenirs</strong>
          <span>
            {trips.souvenirs.length}/{SOUVENIRS.length}
          </span>
        </div>
        <div className="hb-souvenirs">
          {SOUVENIRS.map((s) => {
            const found = trips.souvenirs.includes(s.id);
            return (
              <span key={s.id} className={found ? 'is-found' : ''} title={found ? `${s.name}. ${s.note}` : `Somewhere in Act ${s.act}. Longer trips find more`}>
                {found ? s.icon : '?'}
              </span>
            );
          })}
        </div>
        <span className="hb-camp-note">Only trips bring these home, one of each.</span>
      </div>
    </section>
  );
}

/** Small friends, and what the harbor still needs. */
export function FriendsPage({ hud, onAction }: PageProps) {
  const { pets, harbor } = hud;
  return (
    <section className="hb-hub-list" aria-label="Small Friends and the Harbor">
      <p className="hb-camp-note">Small foes get curious about somebody who keeps meeting their family. Look for a “?” by the fire, and bring what they like. {TREATS_NEEDED} treats make a friend. The one who walks with you digs something up now and then, the others live in your garden.</p>
      {PETS.map((pet) => {
        const isFriend = pets.friends.includes(pet.id);
        const met = countRelatives(pet, hud.codex);
        const isShy = met >= pet.after.count;
        const along = pets.with === pet.id;
        return (
          <div key={pet.id} className={`hb-upgrade-card ${along ? 'is-maxed' : ''}`}>
            <div className="hb-upgrade-head">
              <img className={`hb-pet-pic ${isFriend || isShy ? '' : 'is-hidden'}`} src={`/assets/pets/${pet.id}.svg`} alt="" />
              <div className="hb-upgrade-info">
                <strong>{isFriend ? pet.name : isShy ? pet.kind : 'Nobody yet'}</strong>
                <span className="hb-upgrade-rank">
                  {isFriend ? pet.friend : isShy ? `Near the fire in Act ${pet.act === 1 ? '1 or 2' : pet.act}. Likes ${nameTreat(pet.treat)} · ${pets.fed[pet.id] ?? 0}/${TREATS_NEEDED}` : `Beat ${pet.after.who} · ${met}/${pet.after.count}`}
                </span>
              </div>
              {isFriend && (
                <button type="button" className={`hb-mini-btn ${along ? '' : 'is-play'}`} onClick={() => onAction({ kind: 'walk', id: along ? null : pet.id })}>
                  {along ? 'Stay home' : 'Come along'}
                </button>
              )}
            </div>
          </div>
        );
      })}
      {(hud.act2Completed || harbor.timber > 0 || hud.sunAmber > 0) && (
        <div className="hb-upgrade-card">
          <div className="hb-plot-head">
            <strong>⚓ Lanternkeep Harbor</strong>
            <span>
              🪵 {harbor.timber} · 🔶 {hud.sunAmber}
            </span>
          </div>
          {HARBOR.map((h) => (
            <span key={h.id} className="hb-camp-note">
              {harbor.fixed.includes(h.id) ? '✅' : h.icon} <strong>{h.name}</strong> · {h.perk}
              {!harbor.fixed.includes(h.id) && ` · 🪵 ${h.cost.timber} 🔶 ${h.cost.amber} ✨ ${h.cost.dust}`}
            </span>
          ))}
          <span className="hb-camp-note">Mend them where they stand, at the harbor in Act 3. Timber and Sun-Amber lie about in the wilds, and come home from trips.</span>
        </div>
      )}
    </section>
  );
}
