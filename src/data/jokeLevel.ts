import type { Vec2 } from '../sim/types';

export type JokeMobKind =
  | 'marching_teapot'
  | 'turnip_knight'
  | 'bouncing_cheese'
  | 'sovereign_kettle';

/**
 * Suspicious Kettle Stone / Strange Portal location on the southern clearing of Campfire Sanctuary,
 * well clear of the top-left HUD and every camp NPC/prop (Rowan, Stash, Kettle Hatch, Cottage Gate, Dummy, Mossback).
 */
export const STRANGE_PORTAL_CAMP_POS: Vec2 = { x: 425, y: 1480 };

export const JOKE_EXIT_POS: Vec2 = { x: 140, y: 490 };
export const JOKE_WIDTH = 1560;
export const JOKE_HEIGHT = 980;
export const JOKE_PORTAL_UNLOCK_DUST = 25;
export const JOKE_PORTAL_UNLOCK_LEVEL = 7;

export interface JokeFoeTemplate {
  kind: JokeMobKind;
  name: string;
  tier: 'normal' | 'miniboss';
  affix: string;
  quip: string;
  nativeLevel: number;
  baseHp: number;
  scale: number;
  attackCooldown: number;
  specialCooldown: number;
  telegraphDamage: number;
  telegraphRadius: number;
  telegraphWindupSec: number;
}

export const JOKE_FOE_TEMPLATES: Record<JokeMobKind, JokeFoeTemplate> = {
  marching_teapot: {
    kind: 'marching_teapot',
    name: 'Marching Teapot',
    tier: 'normal',
    affix: 'Whistles In 4/4 Time',
    quip: '“Short, stout, and terribly cross!”',
    nativeLevel: 7,
    baseHp: 170,
    scale: 0.44,
    attackCooldown: 1.75,
    specialCooldown: 5.4,
    telegraphDamage: 24,
    telegraphRadius: 72,
    telegraphWindupSec: 1.05,
  },
  turnip_knight: {
    kind: 'turnip_knight',
    name: 'Sir Turnip-at-Arms',
    tier: 'normal',
    affix: 'Root-Bound Chivalry',
    quip: '“Have at thee, unsteeped knave!”',
    nativeLevel: 7,
    baseHp: 195,
    scale: 0.46,
    attackCooldown: 1.85,
    specialCooldown: 5.8,
    telegraphDamage: 28,
    telegraphRadius: 68,
    telegraphWindupSec: 1.1,
  },
  bouncing_cheese: {
    kind: 'bouncing_cheese',
    name: 'Bouncing Wheel of Cheddar',
    tier: 'normal',
    affix: 'Aged & Unruly',
    quip: '“*thwomp-boing-thwomp*”',
    nativeLevel: 7,
    baseHp: 165,
    scale: 0.45,
    attackCooldown: 1.65,
    specialCooldown: 4.9,
    telegraphDamage: 26,
    telegraphRadius: 64,
    telegraphWindupSec: 0.95,
  },
  sovereign_kettle: {
    kind: 'sovereign_kettle',
    name: 'The Sovereign of Steeped Tea',
    tier: 'miniboss',
    affix: 'Monarch of Oolong · High Tea Royalty',
    quip: '“You dare arrive without a saucer?!”',
    nativeLevel: 7,
    baseHp: 2200,
    scale: 0.72,
    attackCooldown: 1.9,
    specialCooldown: 3.6,
    telegraphDamage: 48,
    telegraphRadius: 195,
    telegraphWindupSec: 1.35,
  },
};

export const JOKE_BOSS_QUIPS: readonly string[] = [
  '“PINKIES UP! THAT IS A ROYAL DECREE!”',
  '“BEHOLD THE ROLLING BOIL OF DESTINY!”',
  '“RAIN OF SHORTBREAD! MIND THE CRUMBS!”',
  '“NOT ONE LUMP OF SUGAR—TWO!!”',
  '“MY LID IS RATTLING WITH RIGHTEOUS INDIGNATION!”',
  '“HOW DARE YOU HOP OVER MY FINEST DARJEELING!”',
];
