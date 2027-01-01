import type { ChasePassiveId, GearSlot } from '../sim/types';

export interface EpicLook {
  slot: GearSlot;
  color: number;
  accent: number;
  /** What the item card says about it. */
  text: string;
}

/** How each Chase Epic shows on the hero while worn. Drawn in `src/render/epicLooks.ts`. */
export const EPIC_LOOKS: Record<ChasePassiveId, EpicLook> = {
  lantern_siphon: { slot: 'weapon', color: 0xffb648, accent: 0xfff0b8, text: 'Your weapon burns with lantern light.' },
  venom_fang: { slot: 'weapon', color: 0x7ddc4a, accent: 0xd9ff9c, text: 'Your weapon drips with venom.' },
  chimebell_echo: { slot: 'weapon', color: 0xe8b94a, accent: 0xfff2c4, text: 'Your weapon hums, and little rings of sound leave it.' },
  bellkeeper_toll: { slot: 'weapon', color: 0x5fe0cf, accent: 0xffe08a, text: 'Your weapon glows like the deep and tolls as it swings.' },
  grumble_crush: { slot: 'helm', color: 0x7d5738, accent: 0xe0b487, text: 'You grow a pair of sleepy bear ears.' },
  clockwork_overdrive: { slot: 'helm', color: 0xc98f3c, accent: 0xffe08a, text: 'A brass gear turns behind your head.' },
  boarhide_ward: { slot: 'chest', color: 0x6b4630, accent: 0xf3e3c4, text: 'Boar bristles and tusks sit on your shoulders.' },
  sunken_ward: { slot: 'chest', color: 0x8b9a92, accent: 0x6fc26b, text: 'Mossy stone rests on your shoulders.' },
  dredge_shell: { slot: 'chest', color: 0xd9a13b, accent: 0x7ef5e3, text: 'Golden shell covers your shoulders, set with sea-glass.' },
  badger_erupt: { slot: 'boots', color: 0x2e1f15, accent: 0xc79a68, text: 'You leave claw prints.' },
  mirehopper_leap: { slot: 'boots', color: 0x4f9e5a, accent: 0xbdf0a0, text: 'Lily pads open where you step.' },
  bramble_echo: { slot: 'trinket', color: 0x4fae5f, accent: 0xff9fb8, text: 'A wreath of brambles turns around you.' },
  rattle_shockwave: { slot: 'trinket', color: 0xe6b23e, accent: 0xfff0b8, text: 'A golden rattle follows you, and shakes.' },
  eclipse_decoy: { slot: 'trinket', color: 0x2b2140, accent: 0xffa64a, text: 'A small eclipse hangs over your shoulder.' },
  veyra_mirror: { slot: 'trinket', color: 0xb79cff, accent: 0xf1eaff, text: 'A mirror lantern floats beside you.' },
  tideglass_haste: { slot: 'trinket', color: 0x5cc8f0, accent: 0xe4fbff, text: 'Drops of tidewater circle you.' },
};
