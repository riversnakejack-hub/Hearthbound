import { describe, expect, it } from 'vitest';
import {
  SNAIL_CAMP_POS,
  SNAIL_CAST_DISMOUNT_COOLDOWN_SEC,
  SNAIL_DEFAULT_SHELL_TINT,
  SNAIL_DISMOUNT_COOLDOWN_SEC,
  SNAIL_DUST_TREAT_COST,
  SNAIL_FEEDINGS_REQUIRED,
  SNAIL_OFFROAD_SPEED_BONUS,
  SNAIL_ROAD_SPEED_BONUS,
} from '../data/mount';
import {
  canMountInArea,
  createDefaultSnailMountState,
  dismountSnailOnCast,
  dismountSnailOnHit,
  feedSnail,
  getSnailSpeedBonus,
  isPointOnOverworldRoad,
  sanitizeSnailMountState,
  tickSnailMount,
  toggleSnailMount,
} from './mount';
import { CAMPFIRE_POS, DUMMY_POS, ELDER_NPC_POS, STASH_POS } from './world';
import { ACT2_DUMMY_POS, ACT2_STASH_POS, DRY_PIER_POS } from './act2World';
import { COTTAGE_GATE_ACT1_POS, COTTAGE_GATE_ACT2_POS } from './housing';

describe('Snail Mount (Roadmap J)', () => {
  it('places snail camp positions cleanly clear of existing camp NPCs and props', () => {
    const act1Props = [CAMPFIRE_POS, ELDER_NPC_POS, STASH_POS, DUMMY_POS, COTTAGE_GATE_ACT1_POS];
    for (const p of act1Props) {
      expect(Math.hypot(SNAIL_CAMP_POS[1].x - p.x, SNAIL_CAMP_POS[1].y - p.y)).toBeGreaterThan(100);
    }
    const act2Props = [DRY_PIER_POS, ACT2_STASH_POS, ACT2_DUMMY_POS, COTTAGE_GATE_ACT2_POS];
    for (const p of act2Props) {
      expect(Math.hypot(SNAIL_CAMP_POS[2].x - p.x, SNAIL_CAMP_POS[2].y - p.y)).toBeGreaterThan(100);
    }
    expect(SNAIL_DEFAULT_SHELL_TINT).toBe(0x7bc27e);
  });

  it('progresses through 3 feedings preferring garden crops and falling back to Hearth Dust', () => {
    let state = createDefaultSnailMountState();
    expect(state).toEqual({ feedings: 0, unlocked: false, mounted: false, dismountCooldownSec: 0 });

    // Feeding 1: prefers available garden crop (0 Dust spent)
    const f1 = feedSnail(state, { harvests: { moon_mint: 2, golden_truffle: 1 }, hearthDust: 100 });
    expect(f1.ok).toBe(true);
    expect(f1.usedCrop).toBe('moon_mint');
    expect(f1.dustSpent).toBe(0);
    expect(f1.justUnlocked).toBe(false);
    expect(f1.state.feedings).toBe(1);
    expect(f1.state.unlocked).toBe(false);
    state = f1.state;

    // Feeding 2: no crops -> falls back to 12 Hearth Dust
    const f2 = feedSnail(state, { harvests: {}, hearthDust: 20 });
    expect(f2.ok).toBe(true);
    expect(f2.usedCrop).toBeUndefined();
    expect(f2.dustSpent).toBe(SNAIL_DUST_TREAT_COST);
    expect(f2.justUnlocked).toBe(false);
    expect(f2.state.feedings).toBe(2);
    expect(f2.state.unlocked).toBe(false);
    state = f2.state;

    // Fails gracefully if neither crops nor enough Dust are available
    const fail = feedSnail(state, { harvests: { sunpetal: 0 }, hearthDust: SNAIL_DUST_TREAT_COST - 1 });
    expect(fail.ok).toBe(false);
    expect(fail.dustSpent).toBe(0);
    expect(fail.state.feedings).toBe(2);

    // Feeding 3: unlocks the mount
    const f3 = feedSnail(state, { harvests: { sunpetal: 1 }, hearthDust: 0 });
    expect(f3.ok).toBe(true);
    expect(f3.usedCrop).toBe('sunpetal');
    expect(f3.dustSpent).toBe(0);
    expect(f3.justUnlocked).toBe(true);
    expect(f3.state.feedings).toBe(SNAIL_FEEDINGS_REQUIRED);
    expect(f3.state.unlocked).toBe(true);
    state = f3.state;

    // Already-unlocked guard prevents extra consumption
    const extra = feedSnail(state, { harvests: { sunpetal: 5 }, hearthDust: 999 });
    expect(extra.ok).toBe(false);
    expect(extra.usedCrop).toBeUndefined();
    expect(extra.dustSpent).toBe(0);
    expect(extra.justUnlocked).toBe(false);
  });

  it('allows mounting only on overworld areas and rejects interiors, dungeons, cottage, and secret level', () => {
    expect(canMountInArea('overworld')).toBe(true);
    expect(canMountInArea('act2_overworld')).toBe(true);
    for (const restricted of [
      'mossy_burrow',
      'thornback_hollow',
      'marcus_sanctum',
      'clockwork_cistern',
      'sunken_belfry',
      'deep_kettle',
      'boss_rush',
      'player_cottage',
      'steeped_pasture',
    ]) {
      expect(canMountInArea(restricted)).toBe(false);
    }

    const locked = createDefaultSnailMountState();
    expect(toggleSnailMount(locked, 'overworld').ok).toBe(false);

    const unlocked = { ...locked, feedings: 3, unlocked: true };
    expect(toggleSnailMount(unlocked, 'mossy_burrow').ok).toBe(false);
    expect(toggleSnailMount(unlocked, 'player_cottage').ok).toBe(false);
    expect(toggleSnailMount(unlocked, 'steeped_pasture').ok).toBe(false);

    const mountedRes = toggleSnailMount(unlocked, 'overworld');
    expect(mountedRes.ok).toBe(true);
    expect(mountedRes.state.mounted).toBe(true);

    // Toggling while mounted dismounts cleanly
    const dismountedRes = toggleSnailMount(mountedRes.state, 'overworld');
    expect(dismountedRes.ok).toBe(true);
    expect(dismountedRes.state.mounted).toBe(false);

    // Works in Act 2 overworld too
    const act2Mounted = toggleSnailMount(unlocked, 'act2_overworld');
    expect(act2Mounted.ok).toBe(true);
    expect(act2Mounted.state.mounted).toBe(true);
  });

  it('grants +45% speed on overworld roads and +25% off-road when mounted, 0% when unmounted', () => {
    const unmounted = { feedings: 3, unlocked: true, mounted: false, dismountCooldownSec: 0 };
    const mounted = { ...unmounted, mounted: true };

    // Act 1 road (between Campfire Sanctuary and Lantern Outskirts / Causeway / Southlands)
    const act1RoadPos = { x: 2650, y: 1100 };
    const act1OffroadPos = { x: 1620, y: 295 }; // Hollow Lantern Stalker northern pocket
    expect(isPointOnOverworldRoad(1, act1RoadPos)).toBe(true);
    expect(isPointOnOverworldRoad(1, act1OffroadPos)).toBe(false);
    expect(getSnailSpeedBonus(unmounted, 1, act1RoadPos)).toEqual({ bonus: 0, onRoad: false });
    expect(getSnailSpeedBonus(mounted, 1, act1RoadPos)).toEqual({
      bonus: SNAIL_ROAD_SPEED_BONUS,
      onRoad: true,
    });
    expect(getSnailSpeedBonus(mounted, 1, act1OffroadPos)).toEqual({
      bonus: SNAIL_OFFROAD_SPEED_BONUS,
      onRoad: false,
    });

    // Act 2 road (Sunken Aqueduct -> Belfry Approach) vs far off-road corner
    const act2RoadPos = { x: 3600, y: 1500 };
    const act2OffroadPos = { x: 420, y: 3800 };
    expect(isPointOnOverworldRoad(2, act2RoadPos)).toBe(true);
    expect(isPointOnOverworldRoad(2, act2OffroadPos)).toBe(false);
    expect(getSnailSpeedBonus(mounted, 2, act2RoadPos)).toEqual({
      bonus: SNAIL_ROAD_SPEED_BONUS,
      onRoad: true,
    });
    expect(getSnailSpeedBonus(mounted, 2, act2OffroadPos)).toEqual({
      bonus: SNAIL_OFFROAD_SPEED_BONUS,
      onRoad: false,
    });
  });

  it('knocks hero off on hit with 4.0s cooldown that blocks remount until ticked down', () => {
    const mounted = { feedings: 3, unlocked: true, mounted: true, dismountCooldownSec: 0 };

    // No-op when already unmounted
    expect(dismountSnailOnHit({ ...mounted, mounted: false }).knockedOff).toBe(false);

    const hit = dismountSnailOnHit(mounted);
    expect(hit.knockedOff).toBe(true);
    expect(hit.state.mounted).toBe(false);
    expect(hit.state.dismountCooldownSec).toBe(SNAIL_DISMOUNT_COOLDOWN_SEC);

    // Blocked while cooldown remains
    const blocked = toggleSnailMount(hit.state, 'overworld');
    expect(blocked.ok).toBe(false);
    expect(blocked.state.mounted).toBe(false);

    // Partially ticked: still blocked
    const mid = tickSnailMount(hit.state, 2.5);
    expect(mid.dismountCooldownSec).toBeCloseTo(1.5, 5);
    expect(toggleSnailMount(mid, 'overworld').ok).toBe(false);

    // Fully ticked: remount succeeds
    const ready = tickSnailMount(mid, 1.5);
    expect(ready.dismountCooldownSec).toBe(0);
    const remount = toggleSnailMount(ready, 'overworld');
    expect(remount.ok).toBe(true);
    expect(remount.state.mounted).toBe(true);
  });

  it('dismounts cleanly on spell cast with a short 1.2s remount pause', () => {
    const mounted = { feedings: 3, unlocked: true, mounted: true, dismountCooldownSec: 0 };
    expect(dismountSnailOnCast({ ...mounted, mounted: false }).dismounted).toBe(false);

    const cast = dismountSnailOnCast(mounted);
    expect(cast.dismounted).toBe(true);
    expect(cast.state.mounted).toBe(false);
    expect(cast.state.dismountCooldownSec).toBe(SNAIL_CAST_DISMOUNT_COOLDOWN_SEC);
    expect(toggleSnailMount(cast.state, 'overworld').ok).toBe(false);

    const ready = tickSnailMount(cast.state, SNAIL_CAST_DISMOUNT_COOLDOWN_SEC);
    expect(ready.dismountCooldownSec).toBe(0);
    expect(toggleSnailMount(ready, 'overworld').ok).toBe(true);
  });

  it('sanitizes legacy or corrupted save payloads safely', () => {
    expect(sanitizeSnailMountState(undefined)).toEqual(createDefaultSnailMountState());
    expect(sanitizeSnailMountState(null)).toEqual(createDefaultSnailMountState());
    expect(sanitizeSnailMountState('bad')).toEqual(createDefaultSnailMountState());
    expect(sanitizeSnailMountState({ feedings: -4, unlocked: false, mounted: true, dismountCooldownSec: 99 })).toEqual({
      feedings: 0,
      unlocked: false,
      mounted: false,
      dismountCooldownSec: 0,
    });
    expect(sanitizeSnailMountState({ feedings: 99, mounted: true, dismountCooldownSec: 3 })).toEqual({
      feedings: SNAIL_FEEDINGS_REQUIRED,
      unlocked: true,
      mounted: false,
      dismountCooldownSec: 0,
    });
    expect(sanitizeSnailMountState({ feedings: 1, unlocked: true })).toEqual({
      feedings: SNAIL_FEEDINGS_REQUIRED,
      unlocked: true,
      mounted: false,
      dismountCooldownSec: 0,
    });
  });
});
