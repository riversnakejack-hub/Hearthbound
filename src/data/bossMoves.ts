import type { MobKind, WorldTier } from '../sim/types';

export interface BossMove {
  name: string;
  /** What to look out for, and what to do about it. */
  sign: string;
  answer: string;
  /** What the fight calls the damage, so a fall can point here. `shot` is any bolt of the boss's own, `venom` its poison. */
  hits?: readonly string[];
  /** Only from this tier on. */
  from?: Exclude<WorldTier, 'cozy'>;
}

/** Every move of every boss, for its page in the Codex. Change a fight, and its line here has to change with it. */
export const BOSS_MOVES: Partial<Record<MobKind, readonly BossMove[]>> = {
  hollow_stalker: [
    { name: 'Lantern Eclipse', sign: 'A ring closes where you stand.', answer: 'Walk out of it. It does not follow.', hits: ['Lantern Eclipse Ring'] },
    { name: 'Three bolts', sign: 'They fly in a fan.', answer: 'Slip between two of them.', hits: ['shot'] },
  ],
  grumble_bear: [
    { name: 'Bear Rush', sign: 'He marks a straight lane through you.', answer: 'Step aside. With a pillar behind you he runs into it and sees stars.', hits: ['Grumblepaw Charge'] },
    { name: 'Stomp', sign: 'He stomps, and rings roll out.', answer: 'Leave the circle, then hop each ring as it reaches you.', hits: ['Grumblepaw Shockwave', 'Grumblepaw Ground Slam'] },
  ],
  elder_bramble_slime: [
    { name: 'Big Bounce', sign: 'He leaps at where you are heading.', answer: 'Turn around while he is in the air.', hits: ['Elder Slime Big Bounce'] },
    { name: 'Goo', sign: 'Puddles stay where he lands.', answer: 'Lead him away from the floor you need.', hits: ['Sticky Goo'] },
    { name: 'Falling to pieces', sign: 'Twice he bursts, and the pieces crawl home.', answer: 'Pop them all. Each one that gets home heals him.' },
  ],
  thornback_matriarch: [{ name: 'Thorn Rush', sign: 'She paws the ground and rushes at where you are heading, several times on harder tiers.', answer: 'Hop as she lands. On Cozy, changing direction while she winds up is enough.', hits: ['Matriarch Thorn Rush'] }],
  mouse_baron: [
    { name: 'Rolling Cheese', sign: 'Wheels roll along marked lanes.', answer: 'Stand between two lanes, or behind a pillar.', hits: ['Rolling Cheese'] },
    { name: 'Flour bags', sign: 'Circles at your feet and around you. They slow.', answer: 'The gaps between the circles are safe.', hits: ['Flour Bomb'] },
    { name: 'Guards!', sign: 'He squeaks for help twice.', answer: 'Beat the guards first. They fall fast.' },
  ],
  honey_badger: [
    { name: 'Burrow', sign: 'She digs down, and a mound follows you.', answer: 'Keep walking. When the mound stops, leave that spot.', hits: ['Honey Badger Eruption'] },
    { name: 'A mother’s temper', sign: 'Both cubs are down.', answer: 'She is faster now and takes 30% more damage. Finish it.' },
  ],
  marcus_rattlesnake: [
    { name: 'Enrage Rattle', sign: 'A huge circle and a lot of noise, for three seconds.', answer: 'Run out of it at once. Inside, it costs half your health.', hits: ["Marcus's Enrage Rattle"] },
    { name: 'Venom spit', sign: 'Each hit adds a stack, up to three.', answer: 'Sidestep it, and cure yourself with slot 4.', hits: ['shot', 'venom'] },
    { name: 'Venom Rain', sign: 'Second phase: one pool where you are heading, two beside it.', answer: 'Turn back, or walk out between them.', hits: ['Venom Rain'] },
    { name: 'Lunge', sign: 'Third phase: he coils and strikes, up to twice.', answer: 'Hop as he lands. After the last miss he is wide open.', hits: ["Marcus's Shedding Lunge"] },
    { name: 'Venom Mark', sign: 'At about half health, a green ring follows you for four seconds.', answer: 'Carry it to the edge of the room and step off. The puddle stays.', hits: ['Your own puddle'], from: 'heroic' },
  ],
  clockwork_mosskeeper: [
    { name: 'Plating', sign: 'Blows do far less than they should.', answer: 'Lure him over an open steam valve. Overheated, he takes much more.' },
    { name: 'Steam Stomp', sign: 'A circle where you stand.', answer: 'Walk out. It slows whoever stays.', hits: ['Clockwork Steam Stomp'] },
    { name: 'Cogwheel Burst', sign: 'Steam around him, then teeth outside it.', answer: 'Out of the steam first, then back in.', hits: ['Cogwheel Burst'] },
    { name: 'Wound Spring', sign: 'Twice a ring of teeth closes around him and starts to turn.', answer: 'Hands off until it runs down. Every blow comes back at you.', hits: ['Wound Spring'], from: 'heroic' },
  ],
  mire_lantern_frog: [
    { name: 'Tongue Yank', sign: 'It reels you in from afar, and croaks.', answer: 'Be ready to hop: the ring comes right after.' },
    { name: 'Croak Wave', sign: 'A ring rolls out.', answer: 'Hop over it.', hits: ['Croak Wave'] },
    { name: 'Belly Flop', sign: 'It leaps at where you are heading.', answer: 'Keep changing direction until it stops.', hits: ['Belly Flop'] },
    { name: 'Fireflies', sign: 'Twice a glowing swarm gathers where it sits, and it eats.', answer: 'Walk away, so that it follows you out. Inside, it heals.', from: 'heroic' },
  ],
  archivist_veyra: [
    { name: 'Pages', sign: 'They fly at where you are heading, and now and then all around her.', answer: 'Stop or turn just as she throws.', hits: ['shot'] },
    { name: 'Spilled Ink', sign: 'Blots run from her feet through you, one after another.', answer: 'Step sideways, never straight back.', hits: ['Spilled Ink'] },
    { name: 'Mirror copies', sign: 'Twice she hides among copies of herself.', answer: 'Hit the one whose lantern is dark. It leaves her dazed.' },
  ],
  gilded_dredge_crab: [
    { name: 'Jeweled Shell', sign: 'The shell shuts, and shards fly out in every direction.', answer: 'Stand in a gap between shards, and save your big spells.', hits: ['Sea-Glass Volley'] },
    { name: 'Tidal Scuttle', sign: 'It runs sideways straight through you.', answer: 'Sidestep. With a pillar in the way it lands on its back.', hits: ['Tidal Scuttle'] },
  ],
  prize_pumpkin: [
    { name: 'Vine Lash', sign: 'Lines spread from him like spokes, and one points at you.', answer: 'Stand between two vines. On harder tiers the next round fills those gaps.', hits: ['Vine Lash'] },
    { name: 'Pip spiral', sign: 'Circles wind outward from him.', answer: 'Walk against the turn.', hits: ['Pip Spiral'] },
    { name: 'Swelling with pride', sign: 'Twice he blows himself up.', answer: 'Hit him with everything, and he pops and lies dazed. Or walk far away.', hits: ['Burst of Pride'] },
  ],
  admiral_pelican: [
    { name: 'Barrels', sign: 'A marked line from him over you.', answer: 'One step sideways clears it. He may fly again at once.', hits: ['Fish Barrel'] },
    { name: 'The Big Gulp', sign: 'He breathes in and pulls.', answer: 'Walk away. Walking is always faster. If he catches nobody he gets hiccups.', hits: ['The Big Gulp'] },
    { name: 'Deckhands', sign: 'Two come with him, and two more at half health.', answer: 'Beat them between his moves.' },
  ],
  bellkeeper_sentinel: [
    { name: 'Bell Toll', sign: 'A ring rolls out, and a hammer marks your spot.', answer: 'Leave the mark, then hop the ring.', hits: ['Bell Toll', 'Bellkeeper Clapper Slam'] },
    { name: 'Chime crystals', sign: 'While any stands, he takes half damage.', answer: 'Break them first.' },
    { name: 'Great Peal', sign: 'Last phase: two rings in a row.', answer: 'Hop both. Then he cools down, and everything hurts him more.' },
    { name: 'Sun and Moon', sign: 'The room splits in two, and a sun or a moon hangs over you.', answer: 'Stand on the half with your own sign before the bells ring.', hits: ['The Wrong Bell'], from: 'heroic' },
  ],
  captain_clackclaw: [
    { name: 'Anchor Drag', sign: 'He marks a lane through you.', answer: 'Stand in front of a crystal and step aside. The crash breaks his shell and leaves him dazed.', hits: ['Anchor Drag'] },
    { name: 'Bubbles', sign: 'Circles fan out toward you.', answer: 'Walk through the gaps.', hits: ['Brine Bubble Burst'] },
    { name: 'Sea-glass shell', sign: 'He pulls it on as his health drops. It turns most blows.', answer: 'Let him run into a crystal.' },
    { name: 'Whirling Claws', sign: 'He spins and follows you.', answer: 'Keep walking away. Save your hop.', hits: ['Whirling Claws'], from: 'adventurer' },
    { name: 'Falling glass', sign: 'The crystal he hits drops splinters around him.', answer: 'Walk in through a gap, and then hit him.', hits: ['Falling Sea-Glass'], from: 'heroic' },
    { name: 'The crew', sign: 'Two mates climb in at half health.', answer: 'Beat them before the next drag.', from: 'heroic' },
  ],
  lighthouse_wisp: [
    { name: 'Prism rings', sign: 'The floor lights up near it, then farther out.', answer: 'Out first, then back in. On Heroic, out once more.', hits: ['Prism Flare Ring'] },
    { name: 'Searchlight', sign: 'A beam turns round the room.', answer: 'Hop through it, or stand behind a pillar. On Heroic a second one comes below half health.', hits: ['Searchlight'] },
    { name: 'Blinding Flash', sign: 'It gathers light for some seconds.', answer: 'Hide behind a pillar. If it blinds nobody, it burns low and takes more damage.', hits: ['Blinding Flash'] },
  ],
  tideglass_kraken: [
    { name: 'Arm slams', sign: 'Circles come down one after another.', answer: 'Walk on. Never back to where one just fell.', hits: ['Kraken Tentacle Slam'] },
    { name: 'Whirlpool', sign: 'It pulls you in, and a ring follows.', answer: 'Walk against the pull, then hop the ring when it lets go.', hits: ['Whirlpool Surge'] },
    { name: 'Dive', sign: 'It goes under and comes up beneath you, two or three times.', answer: 'Keep moving. After the last time it lies high and dry.', hits: ['Up From Below'] },
    { name: 'Loose arms', sign: 'Arms break through the dock as it tires.', answer: 'Cut them down early.', hits: ['Grasping Arm'] },
    { name: 'Ink', sign: 'Every slam leaves a dark puddle.', answer: 'Do not stand in it. It slows and stings.', hits: ['Spilled Ink'], from: 'adventurer' },
  ],
  old_barnacle_king: [
    { name: 'Scepter', sign: 'A line of blows runs from him through you.', answer: 'One step sideways.', hits: ['Scepter Blow'] },
    { name: 'Undertow', sign: 'Rings roll out from the throne.', answer: 'Hop each one.', hits: ['Barnacle King Undertow'] },
    { name: 'Maelstrom', sign: 'The floor splits into slices. Two stay green.', answer: 'Stand in the green. In the next storm it moves on by one, always the same way round.', hits: ['Maelstrom'] },
    { name: 'Wall of Water', sign: 'A wave crosses the whole room.', answer: 'Find the gap and stand in it, or hop.', hits: ['Wall of Water'] },
    { name: 'Harbor buoys', sign: 'Second phase: three buoys halve all damage to him.', answer: 'Break all three, and his own lamp blinds him.' },
    { name: 'The Great Lamp', sign: 'Last phase: beams sweep round the room.', answer: 'Hop through, or stay behind a pillar.', hits: ['The Great Lamp'], from: 'adventurer' },
    { name: 'Reef guards', sign: 'Two guards climb in.', answer: 'Beat them while he rests.', from: 'heroic' },
  ],
};
