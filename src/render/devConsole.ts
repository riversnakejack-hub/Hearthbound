import type { FightMeter } from './fightMeter';

export interface DevTuningState {
  damageMult: number;
  speedMult: number;
  godMode: boolean;
}

export interface DevConsoleActions {
  state: DevTuningState;
  grantDust: (amount: number) => void;
  grantBrass: (amount: number) => void;
  grantRune: () => void;
  grantKeepsakesAndKeys: () => void;
  spawnChaseEpic: () => void;
  resetCooldowns: () => void;
  toggleNightfallAnywhere: () => void;
  triggerFallingStar: () => void;
  openBossRush: () => void;
  lightAllLanterns: () => void;
  unlockKettleCheckpoints: () => void;
  levelUp: () => void;
  refillFlask: () => void;
  teleportArea: (area: string) => void;
  resetDps: () => void;
  fightMeter: FightMeter;
  setTide: (high: boolean) => void;
  setLevel: (level: number) => void;
  /** Ordinary rares for the hero's level, for an honest test of a fight. */
  wearEverydayGear: () => void;
}

/**
 * Dev-only F9 Tweakpane Balance & Debug Console.
 * Uses dynamic import so zero bytes are bundled into production builds.
 */
interface TweakpaneFolderLike {
  addBinding: (obj: object, key: string, opts?: Record<string, unknown>) => unknown;
  addButton: (opts: { title: string }) => { on: (event: 'click', cb: () => void) => void };
}

interface TweakpaneLike extends TweakpaneFolderLike {
  element: HTMLElement;
  dispose: () => void;
  addFolder: (opts: { title: string }) => TweakpaneFolderLike;
}

export function createDevConsoleController(actions: DevConsoleActions): {
  toggle: () => void;
  dispose: () => void;
} {
  let pane: TweakpaneLike | null = null;
  let visible = false;

  const ensureMounted = async () => {
    if (!import.meta.env.DEV) return;
    if (pane) return;
    const { Pane } = await import('tweakpane');
    const created = new Pane({ title: 'Hearthbound Dev Console (F9)' }) as unknown as TweakpaneLike;
    created.element.style.position = 'fixed';
    created.element.style.top = '72px';
    created.element.style.right = '16px';
    created.element.style.maxHeight = 'calc(100vh - 90px)';
    created.element.style.overflowY = 'auto';
    created.element.style.zIndex = '9999';

    const combat = created.addFolder({ title: 'Live Combat Tuning' });
    combat.addBinding(actions.state, 'damageMult', { min: 0.25, max: 5, step: 0.25, label: 'Hero Dmg ×' });
    combat.addBinding(actions.state, 'speedMult', { min: 0.5, max: 2.5, step: 0.1, label: 'Hero Speed ×' });
    combat.addBinding(actions.state, 'godMode', { label: 'God Mode' });

    const fight = created.addFolder({ title: 'Last Fight' });
    fight.addBinding(actions.fightMeter, 'summary', { readonly: true, multiline: true, rows: 3, interval: 400, label: 'Result' });
    fight.addButton({ title: '🧥 Wear Ordinary Gear for My Level' }).on('click', () => actions.wearEverydayGear());
    fight.addButton({ title: 'Jump to Lv 21 (Act 3 start)' }).on('click', () => actions.setLevel(21));
    fight.addButton({ title: 'Jump to Lv 25' }).on('click', () => actions.setLevel(25));
    fight.addButton({ title: '🐚 Low Tide Now' }).on('click', () => actions.setTide(false));
    fight.addButton({ title: '🌊 High Tide Now' }).on('click', () => actions.setTide(true));

    const quick = created.addFolder({ title: 'Quick Actions' });
    quick.addButton({ title: '+100 Hearth Dust' }).on('click', () => actions.grantDust(100));
    quick.addButton({ title: '+15 Sunken Brass' }).on('click', () => actions.grantBrass(15));
    quick.addButton({ title: '+1 Random Rune' }).on('click', () => actions.grantRune());
    quick.addButton({ title: '+5 Keepsakes & +3 Keys' }).on('click', () => actions.grantKeepsakesAndKeys());
    quick.addButton({ title: '✨ Drop Random Chase Epic' }).on('click', () => actions.spawnChaseEpic());
    quick.addButton({ title: '⚡ Reset All Cooldowns (incl. Ult)' }).on('click', () => actions.resetCooldowns());
    quick.addButton({ title: '🌙 Toggle Nightfall Anywhere' }).on('click', () => actions.toggleNightfallAnywhere());
    quick.addButton({ title: '🌠 Trigger Falling Star Race' }).on('click', () => actions.triggerFallingStar());
    quick.addButton({ title: '🏆 Open Boss Rush Gauntlet' }).on('click', () => actions.openBossRush());
    quick.addButton({ title: '🏮 Light All Lanterns & Waystones' }).on('click', () => actions.lightAllLanterns());
    quick.addButton({ title: '🪜 Unlock Kettle F5/F10 Checkpoints' }).on('click', () => actions.unlockKettleCheckpoints());
    quick.addButton({ title: 'Level Up (+1)' }).on('click', () => actions.levelUp());
    quick.addButton({ title: 'Refill Flask (3/3)' }).on('click', () => actions.refillFlask());
    quick.addButton({ title: 'Reset DPS Meter' }).on('click', () => actions.resetDps());

    const tp = created.addFolder({ title: 'Teleport' });
    tp.addButton({ title: 'Act 1 · Campfire' }).on('click', () => actions.teleportArea('overworld'));
    tp.addButton({ title: 'Act 1 · Mossy Burrow' }).on('click', () => actions.teleportArea('mossy_burrow'));
    tp.addButton({ title: 'Act 1 · Thornback Hollow' }).on('click', () => actions.teleportArea('thornback_hollow'));
    tp.addButton({ title: 'Act 1 · Miller’s Cellar' }).on('click', () => actions.teleportArea('mill_cellar'));
    tp.addButton({ title: 'Act 1 · Keeper’s Cellar' }).on('click', () => actions.teleportArea('keepers_cellar'));
    tp.addButton({ title: 'Act 1 · Rootway Below' }).on('click', () => actions.teleportArea('rootway_deep'));
    tp.addButton({ title: 'Act 2 · Engine Deeps' }).on('click', () => actions.teleportArea('engine_deeps'));
    tp.addButton({ title: 'Act 2 · Sunken Stacks' }).on('click', () => actions.teleportArea('sunken_stacks'));
    tp.addButton({ title: 'Act 1 · Marcus Sanctum' }).on('click', () => actions.teleportArea('marcus_sanctum'));
    tp.addButton({ title: 'Act 2 · Dry Pier' }).on('click', () => actions.teleportArea('act2_overworld'));
    tp.addButton({ title: 'Act 2 · Clockwork Cistern' }).on('click', () => actions.teleportArea('clockwork_cistern'));
    tp.addButton({ title: 'Act 2 · Mire Grotto' }).on('click', () => actions.teleportArea('mire_grotto'));
    tp.addButton({ title: 'Act 2 · Drowned Scriptorium' }).on('click', () => actions.teleportArea('drowned_scriptorium'));
    tp.addButton({ title: 'Act 2 · Barnacle Vault' }).on('click', () => actions.teleportArea('barnacle_vault'));
    tp.addButton({ title: 'Act 2 · Tangled Conservatory' }).on('click', () => actions.teleportArea('tangled_conservatory'));
    tp.addButton({ title: 'Act 2 · Sunken Belfry' }).on('click', () => actions.teleportArea('sunken_belfry'));
    tp.addButton({ title: 'Act 3 · Lanternkeep Harbor' }).on('click', () => actions.teleportArea('act3_overworld'));
    tp.addButton({ title: '🪜 Deep Kettle (Floor 1)' }).on('click', () => actions.teleportArea('deep_kettle'));
    tp.addButton({ title: '☠ Deep Kettle (Boss F5)' }).on('click', () => actions.teleportArea('deep_kettle_boss'));
    tp.addButton({ title: '🫖 The Steeped Pasture (Secret)' }).on('click', () => actions.teleportArea('steeped_pasture'));

    pane = created;
  };

  return {
    toggle: () => {
      if (!import.meta.env.DEV) return;
      visible = !visible;
      void ensureMounted().then(() => {
        if (pane) pane.element.style.display = visible ? 'block' : 'none';
      });
    },
    dispose: () => {
      if (pane) {
        pane.dispose();
        pane = null;
      }
    },
  };
}
