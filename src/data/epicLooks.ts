import type { ChasePassiveId, ExtraTransmogId, GearSlot, LookId } from '../sim/types';

export interface EpicLook {
  slot: GearSlot;
  name: string;
  color: number;
  accent: number;
  /** What the item card or Wardrobe says about it. */
  text: string;
  /** How to unlock in Wardrobe (shown on locked cards). */
  unlockHint?: string;
  /** Optional flavor badge for class/theme styling. */
  tag?: string;
  /** Footprint style for boot looks. */
  footprint?: 'claws' | 'lily' | 'ember' | 'star';
}

/** How each Chase Epic shows on the hero while worn. Drawn in `src/render/epicLooks.ts`. */
export const EPIC_LOOKS: Record<ChasePassiveId, EpicLook> = {
  lantern_siphon: { slot: 'weapon', name: 'Lantern-Heart Shortblade', color: 0xffb648, accent: 0xfff0b8, text: 'Your weapon burns with lantern light.', unlockHint: 'Find Lantern-Heart Shortblade (Act 1)', tag: 'Epic' },
  venom_fang: { slot: 'weapon', name: "De Rattlesnake's Fangblade", color: 0x7ddc4a, accent: 0xd9ff9c, text: 'Your weapon drips with glowing emerald venom.', unlockHint: "Find De Rattlesnake's Fangblade (Marcus)", tag: 'Boss Epic' },
  chimebell_echo: { slot: 'weapon', name: 'Chimebell Focus', color: 0xe8b94a, accent: 0xfff2c4, text: 'Your weapon hums with resonant bronze chime rings.', unlockHint: 'Find Chimebell Focus (Act 2)', tag: 'Epic' },
  bellkeeper_toll: { slot: 'weapon', name: "Bellkeeper's Clapper", color: 0x5fe0cf, accent: 0xffe08a, text: 'Your weapon glows like the deep and tolls as it swings.', unlockHint: "Find Bellkeeper's Clapper (Bellkeeper)", tag: 'Boss Epic' },
  grumble_crush: { slot: 'helm', name: "Old Grumblepaw's Slumberhelm", color: 0x7d5738, accent: 0xe0b487, text: 'You grow a pair of cozy sleepy bear ears.', unlockHint: "Find Old Grumblepaw's Slumberhelm", tag: 'Boss Epic' },
  clockwork_overdrive: { slot: 'helm', name: 'Clockwork Gear-Helm', color: 0xc98f3c, accent: 0xffe08a, text: 'A spinning brass clockwork halo turns behind your head.', unlockHint: 'Find Clockwork Gear-Helm (Mosskeeper)', tag: 'Boss Epic' },
  boarhide_ward: { slot: 'chest', name: 'Boarhide Hearthcloak', color: 0x6b4630, accent: 0xf3e3c4, text: 'Boar bristles and ivory tusks sit on your shoulders.', unlockHint: 'Find Boarhide Hearthcloak (Act 1)', tag: 'Epic' },
  sunken_ward: { slot: 'chest', name: 'Sunken Stoneguard', color: 0x8b9a92, accent: 0x6fc26b, text: 'Moss-draped ancient stone pauldrons guard your shoulders.', unlockHint: 'Find Sunken Stoneguard (Act 2)', tag: 'Epic' },
  dredge_shell: { slot: 'chest', name: "Dredge-King's Carapace", color: 0xd9a13b, accent: 0x7ef5e3, text: 'Gilded shell plates set with sea-glass cover your shoulders.', unlockHint: "Find Dredge-King's Carapace (Barnacle Vault)", tag: 'Secret Epic' },
  badger_erupt: { slot: 'boots', name: 'Badger-Claw Burrow Treads', color: 0x2e1f15, accent: 0xc79a68, text: 'You leave bold claw prints in the earth.', unlockHint: 'Find Badger-Claw Burrow Treads (Honey Badger)', tag: 'Boss Epic', footprint: 'claws' },
  mirehopper_leap: { slot: 'boots', name: 'Mirehopper Treads', color: 0x4f9e5a, accent: 0xbdf0a0, text: 'Blooming lily pads open wherever you step.', unlockHint: 'Find Mirehopper Treads (Mire-Lantern Frog)', tag: 'Boss Epic', footprint: 'lily' },
  bramble_echo: { slot: 'trinket', name: 'Bramblecrown Signet', color: 0x4fae5f, accent: 0xff9fb8, text: 'A flowering wreath of woodland brambles orbits you.', unlockHint: 'Find Bramblecrown Signet (Elder Slime)', tag: 'Boss Epic' },
  rattle_shockwave: { slot: 'trinket', name: "Marcus's Golden Rattle", color: 0xe6b23e, accent: 0xfff0b8, text: 'A golden serpent rattle hovers and shakes beside you.', unlockHint: "Find Marcus's Golden Rattle (Marcus)", tag: 'Boss Epic' },
  eclipse_decoy: { slot: 'trinket', name: 'Eclipse Lantern Band', color: 0x2b2140, accent: 0xffa64a, text: 'A burning miniature eclipse hangs over your shoulder.', unlockHint: 'Find Eclipse Lantern Band (Hollow Stalker)', tag: 'Secret Epic' },
  veyra_mirror: { slot: 'trinket', name: "Veyra's Mirror Lantern", color: 0xb79cff, accent: 0xf1eaff, text: 'A shimmering mirror lantern floats beside you.', unlockHint: "Find Veyra's Mirror Lantern (Archivist Veyra)", tag: 'Boss Epic' },
  tideglass_haste: { slot: 'trinket', name: 'Tideglass Band', color: 0x5cc8f0, accent: 0xe4fbff, text: 'Luminous droplets of tidewater circle around you.', unlockHint: 'Find Tideglass Band (Act 2)', tag: 'Epic' },
  crumb_crown: { slot: 'helm', name: "Crumb's Baker Crown", color: 0xf7efe0, accent: 0xf2c252, text: 'A proud gilded baker’s crown perches atop your head.', unlockHint: "Find Crumb's Baker Crown (Baron von Crumb)", tag: 'Boss Epic' },
  marrowby_roots: { slot: 'boots', name: "Marrowby's Vine-Stalker Greaves", color: 0x4ca84a, accent: 0xffa64a, text: 'Sprouting pumpkin-vine footprints trail behind your steps.', unlockHint: "Find Marrowby's Vine-Stalker Greaves (Lord Marrowby)", tag: 'Boss Epic', footprint: 'lily' },
  admiral_tricorne: { slot: 'helm', name: "Billowbeak's Brass Tricorne", color: 0x22384a, accent: 0xf2c252, text: 'A brass-trimmed admiral’s tricorne with a gull feather.', unlockHint: "Find Billowbeak's Brass Tricorne (Admiral Billowbeak)", tag: 'Boss Epic' },
  tideglass_surge: { slot: 'trinket', name: 'Tideglass Charm', color: 0x5ae6cc, accent: 0xffe49e, text: 'Polished shards of amber and sea-glass orbit beside your shoulder.', unlockHint: 'Find Tideglass Charm (Act 3)', tag: 'Act 3 Epic' },
  harborlight_glide: { slot: 'boots', name: 'Harborlight Boots', color: 0xf4a836, accent: 0x7ef5e3, text: 'Sunlit seafoam star-sparkles shimmer beneath every footstep.', unlockHint: 'Find Harborlight Boots (Act 3)', tag: 'Act 3 Epic', footprint: 'star' },
  clackclaw_snare: { slot: 'weapon', name: "Clackclaw's Reefbreaker", color: 0xe86b42, accent: 0x7ef5e3, text: 'Coral-plated edge trailing bright seafoam sparks.', unlockHint: "Find Clackclaw's Reefbreaker (Captain Clackclaw)", tag: 'Act 3 Boss' },
  lighthouse_prism: { slot: 'chest', name: "Beacon-Keeper's Prism Mantle", color: 0x28566b, accent: 0xffe27a, text: 'Golden-hour lighthouse mantle with brass prism pauldrons.', unlockHint: "Find Beacon-Keeper's Prism Mantle (Lighthouse Wisp)", tag: 'Act 3 Boss' },
  kraken_undertow: { slot: 'boots', name: 'Kraken-Ink Greaves', color: 0x2f3b5c, accent: 0x5ae6cc, text: 'Bioluminescent teal ripples bloom under your stride.', unlockHint: 'Find Kraken-Ink Greaves (Tide-Glass Kraken)', tag: 'Act 3 Boss', footprint: 'lily' },
  barnacle_king_crown: { slot: 'helm', name: "Barnacle King's Lighthouse Crown", color: 0xf2b857, accent: 0x7ef5e3, text: 'A sea-carved golden crown topped with a spinning miniature beacon.', unlockHint: "Find Barnacle King's Lighthouse Crown (Old Barnacle King)", tag: 'Act 3 Trophy' },
};

/** Class-themed Robes, Heavy Armor, Crowns, Weapons & Trails unlocked via milestones & feats! */
export const EXTRA_TRANSMOGS: Record<ExtraTransmogId, EpicLook> = {
  tmog_solaris_blade: {
    slot: 'weapon',
    name: 'Solaris Sunfire Relic',
    color: 0xff6b2b,
    accent: 0xfff2a6,
    text: 'Crowns your weapon with a blazing miniature sun-disc and solar flares.',
    unlockHint: 'Reach Level 10 or finish Act 1',
    tag: 'Pyromancer Style',
  },
  tmog_astral_edge: {
    slot: 'weapon',
    name: 'Astral Constellation Edge',
    color: 0x5ef2d6,
    accent: 0xb99cff,
    text: 'Sheathes your blade or staff in starlit crystal and drifting constellation sparks.',
    unlockHint: 'Reach Level 12',
    tag: 'Warden Style',
  },
  tmog_admiral_anchor: {
    slot: 'weapon',
    name: "Admiral's Gilded Anchor",
    color: 0xd9a441,
    accent: 0x7ef5e3,
    text: 'Forges a heavy brass-and-seafoam anchor crest onto your weapon.',
    unlockHint: 'Reach Level 16 or defeat Admiral Billowbeak',
    tag: 'Knight Style',
  },
  tmog_hearth_crown: {
    slot: 'helm',
    name: 'Crown of the First Hearth',
    color: 0xffc845,
    accent: 0xff6a2b,
    text: 'A royal ember-forged diadem topped with a floating flame jewel.',
    unlockHint: 'Silence Marcus De Rattlesnake (Act 1)',
    tag: 'Act 1 Trophy',
  },
  tmog_antler_greathelm: {
    slot: 'helm',
    name: 'Ironbark Antler Greathelm',
    color: 0xb88644,
    accent: 0x7de89c,
    text: 'Sweeping golden-oak stag antlers rise proudly from your helm.',
    unlockHint: 'Reach Level 8',
    tag: 'Knight / Warden',
  },
  tmog_clockmaker_hat: {
    slot: 'helm',
    name: "Clockmaker's Top Hat",
    color: 0x2d2a38,
    accent: 0xe6b85c,
    text: 'A dapper dark-velvet top hat fitted with shining brass goggles.',
    unlockHint: 'Reach Level 14',
    tag: 'Sunday Best',
  },
  tmog_choir_halo: {
    slot: 'helm',
    name: 'Drowned Choir Halo',
    color: 0x7ef5e3,
    accent: 0xffe48a,
    text: 'A cracked sunken-gold cathedral halo ringed with chiming motes.',
    unlockHint: 'Silence the Bellkeeper Sentinel (Act 2)',
    tag: 'Act 2 Trophy',
  },
  tmog_cinder_robes: {
    slot: 'chest',
    name: 'Cinder-Weaver Robes',
    color: 0xa62626,
    accent: 0xffcc5c,
    text: 'Flowing crimson-and-gold archmage mantle with a billowing ember cape.',
    unlockHint: 'Reach Level 6',
    tag: 'Pyromancer Robe',
  },
  tmog_bulwark_plate: {
    slot: 'chest',
    name: 'Ironbark Gilded Bulwark Plate',
    color: 0x2d5e3e,
    accent: 0xf2c252,
    text: 'Heavy brass-trimmed paladin pauldrons, crested tabard, and royal cape.',
    unlockHint: 'Reach Level 8',
    tag: 'Heavy Armor',
  },
  tmog_starlight_cloak: {
    slot: 'chest',
    name: 'Starlight Warden Cloak',
    color: 0x1d4745,
    accent: 0x7ef5e3,
    text: 'Deep pine-and-teal spellblade mantle with a flowing starry cloak.',
    unlockHint: 'Reach Level 6',
    tag: 'Ranger Cloak',
  },
  tmog_phoenix_stride: {
    slot: 'boots',
    name: 'Phoenix Ember Stride',
    color: 0xff6b2b,
    accent: 0xffe27a,
    text: 'Leaves smoldering golden-amber flame footprints wherever you walk.',
    unlockHint: 'Reach Level 10',
    tag: 'Fire Trail',
    footprint: 'ember',
  },
  tmog_astral_walk: {
    slot: 'boots',
    name: 'Astral Starlight Walk',
    color: 0x6ff5dd,
    accent: 0xffe27a,
    text: 'Twinkling teal-and-gold constellation stars bloom beneath your steps.',
    unlockHint: 'Reach Level 15',
    tag: 'Star Trail',
    footprint: 'star',
  },
  tmog_midnight_mantle: {
    slot: 'chest',
    name: 'Midnight Lantern Mantle',
    color: 0x1d2347,
    accent: 0xffd56b,
    text: 'Deep twilight cloak stitched with warm lantern constellations.',
    unlockHint: 'Defeat 50 foes during Nightfall (Lantern in the Dark)',
    tag: 'Nightfall Trophy',
  },
  tmog_soot_crown: {
    slot: 'helm',
    name: 'Soot-Forged Kettle Crown',
    color: 0x3b2c26,
    accent: 0xff9a3d,
    text: 'An ember-rimmed iron kettle coronet forged in the Deep Kettle.',
    unlockHint: 'Clear Floor 5 of The Deep Kettle',
    tag: 'Deep Kettle F5',
  },
  tmog_boilerplate_mantle: {
    slot: 'chest',
    name: 'Abyssal Boilerplate Mantle',
    color: 0x4f3926,
    accent: 0x6ff5dd,
    text: 'Riveted brass steam-pauldrons venting luminous teal Kettle vapor.',
    unlockHint: 'Clear Floor 10 of The Deep Kettle',
    tag: 'Deep Kettle F10',
  },
  tmog_warden_oathblade: {
    slot: 'weapon',
    name: 'Oathblade of the First Watch',
    color: 0x63e6a8,
    accent: 0xffe48a,
    text: 'Emerald-gold Lantern Guild sigils orbit along your weapon’s edge.',
    unlockHint: 'Complete Hearth Warden’s Origin Quest (The Lamplighter’s Oath)',
    tag: 'Warden Origin',
  },
  tmog_pyro_hearthstaff: {
    slot: 'weapon',
    name: 'Dean’s Singed Sun-Kettle Staff',
    color: 0xff7b29,
    accent: 0xfff3a8,
    text: 'Crowns your weapon with a hovering miniature sun-kettle venting golden sparks.',
    unlockHint: 'Complete Ember Pyromancer’s Origin Quest (The Apprentice Who Burned the Kettle)',
    tag: 'Pyromancer Origin',
  },
  tmog_knight_worldhammer: {
    slot: 'weapon',
    name: 'Living Heartwood Greatmaul',
    color: 0xc28a3a,
    accent: 0x7ef08a,
    text: 'Sprouting emerald oak leaves and golden heartwood runes wreath your weapon.',
    unlockHint: 'Complete Ironbark Knight’s Origin Quest (The Gatekeeper Without a Gate)',
    tag: 'Knight Origin',
  },
  tmog_teacosy_crown: {
    slot: 'helm',
    name: 'Royal Tea-Cosy Crown',
    color: 0xc04a45,
    accent: 0xf7d26b,
    text: 'A delightfully puffy quilted tea-cosy crown topped with a golden pom-pom and floating steam curls.',
    unlockHint: 'Defeat The Sovereign of Steeped Tea in The Steeped Pasture',
    tag: 'Secret Tea Party',
  },
};

export const ALL_LOOKS: Record<LookId, EpicLook> = {
  ...EPIC_LOOKS,
  ...EXTRA_TRANSMOGS,
};

export const ALL_LOOK_IDS: readonly LookId[] = Object.keys(ALL_LOOKS) as LookId[];
