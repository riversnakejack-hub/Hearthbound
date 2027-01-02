import { Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import { DYE_MAP } from '../data/dyes';
import { SNAIL_DEFAULT_SHELL_TINT, SNAIL_FEEDINGS_REQUIRED, SNAIL_NAME } from '../data/mount';
import type { DyeState, SnailMountState, Vec2 } from '../sim/types';

export function resolveSnailShellTint(dyes: DyeState | undefined): number {
  const cloakDye = dyes?.applied.cloak;
  if (cloakDye && DYE_MAP[cloakDye]) return DYE_MAP[cloakDye].color;
  return SNAIL_DEFAULT_SHELL_TINT;
}

export interface CampSnailProp {
  container: Container;
  sync: (state: SnailMountState, dyes: DyeState | undefined, t: number) => void;
}

/** Places Mossback the Giant Moss-Snail in Campfire Sanctuary or The Dry Pier. */
export function createCampSnailProp(
  pos: Vec2,
  bodyTex: Texture | null,
  shellTex: Texture | null,
  state: SnailMountState,
  dyes: DyeState | undefined,
  onClick: () => void,
): CampSnailProp {
  const container = new Container();
  container.x = pos.x;
  container.y = pos.y;
  container.zIndex = pos.y;
  container.eventMode = 'static';
  container.cursor = 'pointer';
  container.on('pointerdown', (ev) => {
    if (ev.button === 0) onClick();
  });

  const shadow = new Graphics();
  shadow.ellipse(0, 6, 36, 13).fill({ color: 0x0b0f0c, alpha: 0.44 });

  const rig = new Container();
  const body = new Sprite(bodyTex ?? undefined);
  body.anchor.set(0.5, 0.88);
  body.scale.set(0.42);
  const shell = new Sprite(shellTex ?? undefined);
  shell.anchor.set(0.5, 0.88);
  shell.scale.set(0.42);
  shell.tint = resolveSnailShellTint(dyes);
  rig.addChild(shell, body);

  const label = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#b5ffd0',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = -58;

  container.addChild(shadow, rig, label);

  const sync = (next: SnailMountState, nextDyes: DyeState | undefined, t: number) => {
    // Hide camp NPC while the hero is actively riding Mossback!
    container.visible = !next.mounted;
    shell.tint = resolveSnailShellTint(nextDyes);
    rig.y = Math.sin(t * 2.1) * 1.8;
    rig.scale.y = 1 + Math.sin(t * 2.1) * 0.025;
    if (next.unlocked) {
      label.text = `🐌 ${SNAIL_NAME} [E] · Ride [Z]`;
      label.style.fill = '#a8ffbc';
    } else {
      label.text = `🐌 ${SNAIL_NAME} [E] · Feed (${next.feedings}/${SNAIL_FEEDINGS_REQUIRED})`;
      label.style.fill = '#ffe49e';
    }
  };

  sync(state, dyes, 0);
  return { container, sync };
}

/** Layered rideable Giant Moss-Snail mounted directly beneath the hero inside heroContainer. */
export class SnailMountVisual {
  readonly container = new Container();
  private readonly body: Sprite;
  private readonly shell: Sprite;
  private trailTimer = 0;

  constructor(bodyTex: Texture | null, shellTex: Texture | null) {
    this.container.zIndex = -2;
    this.container.visible = false;

    this.shell = new Sprite(shellTex ?? undefined);
    this.shell.anchor.set(0.5, 0.88);
    this.shell.scale.set(0.52);
    this.shell.x = -2;
    this.shell.y = 14;

    this.body = new Sprite(bodyTex ?? undefined);
    this.body.anchor.set(0.5, 0.88);
    this.body.scale.set(0.52);
    this.body.x = -2;
    this.body.y = 14;

    this.container.addChild(this.shell, this.body);
  }

  sync(
    mounted: boolean,
    dyes: DyeState | undefined,
    moving: boolean,
    onRoad: boolean,
    dt: number,
    t: number,
    spawnSparkle?: (color: number) => void,
  ): void {
    this.container.visible = mounted;
    if (!mounted) {
      this.trailTimer = 0;
      return;
    }
    this.shell.tint = resolveSnailShellTint(dyes);
    const glide = moving ? Math.sin(t * 10) * 1.6 : Math.sin(t * 2.4) * 0.8;
    this.container.y = glide;
    this.container.scale.set(1 + (moving ? Math.sin(t * 10) * 0.035 : 0), 1 - (moving ? Math.sin(t * 10) * 0.02 : 0));

    if (moving && spawnSparkle) {
      this.trailTimer += dt;
      const interval = onRoad ? 0.1 : 0.18;
      if (this.trailTimer >= interval) {
        this.trailTimer = 0;
        spawnSparkle(onRoad ? 0xffe484 : 0x8ef5a8);
      }
    }
  }
}
