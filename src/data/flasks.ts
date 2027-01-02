import type { FlaskId } from '../sim/types';

export interface FlaskDef {
  id: FlaskId;
  name: string;
  icon: string;
  charges: number;
  /** Foes to beat for one more sip, far from the fire. */
  killsPerCharge: number;
  /** Share of full health. */
  heal: number;
  /** Share of full health the amber shield takes before the hero is hurt. */
  shield: number;
  shieldSec: number;
  /** Washes out all venom, not only one layer. */
  cleansAll: boolean;
  text: string;
  goodFor: string;
}

/** What the well at camp can put in the Hearth Flask. All give about the same in total, for different ways to fight. */
export const FLASKS: readonly FlaskDef[] = [
  { id: 'sips', name: 'Three Good Sips', icon: '🧪', charges: 3, killsPerCharge: 3, heal: 0.35, shield: 0, shieldSec: 0, cleansAll: false, text: 'Three sips, each worth 35% of your health.', goodFor: 'Forgiving. Good for long walks and new places.' },
  { id: 'gulp', name: 'One Big Gulp', icon: '🫙', charges: 1, killsPerCharge: 7, heal: 1, shield: 0, shieldSec: 0, cleansAll: true, text: 'One gulp: full health and every drop of venom gone.', goodFor: 'For those who like to wait until the last moment.' },
  { id: 'amber', name: 'Liquid Amber', icon: '🛡️', charges: 2, killsPerCharge: 4, heal: 0.12, shield: 0.45, shieldSec: 7, cleansAll: false, text: 'Two sips. Each heals 12% and grows a shield for 7 seconds that takes the next 45% of your health in damage.', goodFor: 'Best drunk before the hit. Works at full health too.' },
];

export const FLASK_MAP = Object.fromEntries(FLASKS.map((f) => [f.id, f])) as Record<FlaskId, FlaskDef>;
