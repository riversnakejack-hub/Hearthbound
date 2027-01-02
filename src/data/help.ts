export type HelpTopic = 'talents' | 'morphs' | 'quests' | 'forge' | 'runes' | 'relics' | 'tiers' | 'gear' | 'camp' | 'map' | 'meals' | 'fishing' | 'hunts' | 'stall';

/** Short answers to "how does this work?", shown behind the little i. */
export const HELP: Record<HelpTopic, { title: string; lines: readonly string[] }> = {
  meals: {
    title: 'How meals work',
    lines: ['One meal at a time. A new one takes the place of the last.', 'Its bonus lasts until you start a New Run, even if you fall or close the game.'],
  },
  fishing: {
    title: 'How fishing works',
    lines: [
      'Walk to a stool by the water and press E. Small dips mean nothing. When the float goes right under, press E again.',
      'Too early or too late costs you nothing, just cast again. Each spot gives three bites on every run.',
      'Fish keep forever, and Hattie cooks them.',
    ],
  },
  hunts: {
    title: 'How hunts work',
    lines: [
      'Pick one named elite per act on every run. It gets half again as much health, hits a little harder and learns one more trick.',
      'Beat it for extra Dust and a brass key, on top of what it always drops. An orange dot on the map shows where it is.',
      'A hunt cannot be swapped, but leaving it alone costs nothing.',
    ],
  },
  stall: {
    title: 'How the stall works',
    lines: ['Three rare pieces for your class and one chest key. They change when you start a New Run in this act.', 'For a surprise instead, Rowan still sells mystery relics.'],
  },
  talents: {
    title: 'How talents work',
    lines: [
      'You start with 1 point and get another every 2 levels, plus 1 for the first win over each act boss.',
      'Each branch opens from the top down. There are more talents than points, so a build is a choice.',
      'Reset is free, so try things out.',
    ],
  },
  morphs: {
    title: 'How Spell Morphs work',
    lines: [
      'A morph gives one of your spells a new form. They open at level 3, 5 and 8.',
      'Pick one form for each spell. Nothing is picked for you: a ✦ on the Talents button means one is waiting.',
      'Swapping is free, any time.',
    ],
  },
  quests: {
    title: 'How quests work',
    lines: [
      'Rowan gives the quests in Act 1, Orin in Act 2. An ! means a new quest, a ? means your reward is ready.',
      'Gold diamonds on the map show where to go. A gold ring means: search somewhere in here.',
      'If you fall, only the fight you were in starts over. New runs never undo your quests.',
    ],
  },
  forge: {
    title: 'How forging works',
    lines: [
      'Forging makes the gear you are wearing stronger, up to +5. It costs Dust and Sunken Brass, and never fails.',
      'Each forge has a 15% chance of a bonus stat on top.',
      'Brass comes from foes, chests and bosses in Act 2.',
    ],
  },
  runes: {
    title: 'How runes work',
    lines: ['A rune adds a special effect to a piece of gear. Runes drop in Act 2, from bosses, chests, shrines and, now and then, ordinary foes.', 'Some runes work together: wear both of a pair, in any two pieces, for an extra effect.'],
  },
  relics: {
    title: 'How Mystery Relics work',
    lines: ['Pay Dust for a surprise item in the slot you choose. It always suits your class, and can be very rare.'],
  },
  tiers: {
    title: 'How World Tiers work',
    lines: [
      'Cozy: foes keep their own level, and hits are softer while you are under level 8.',
      'Adventurer: foes match your level and hit harder, with better drops and more XP.',
      'Heroic: foes are 2 levels above you. Hop out of everything marked on the ground.',
      'Changing the tier starts a fresh run in every act.',
    ],
  },
  gear: {
    title: 'How gear works',
    lines: [
      'Any class can wear any gear, and drops lean toward your class.',
      'The DPS Score sums up how much an item helps your damage. Green means better than what you are wearing. It counts health only a little, so look at Vitality too if you fall often.',
      'Teal set pieces give a bonus at 2 worn and a bigger one at 4. Amber named rares change how one spell works. The salvage-all buttons leave both alone.',
      'Wooden chests just open. Brass ones need a 🔑 from named elites or finished quests, royal ones a 👑 from act bosses. Some foes carry treasure maps: dig where the red X is.',
      'Lock items you want to keep: they are never salvaged. Salvaging turns the rest into Dust.',
    ],
  },
  camp: {
    title: 'How the camp works',
    lines: [
      'Bounties are small jobs that fill up as you play. Claim them here for Dust and XP.',
      'Upgrades cost 🎗️ Keepsakes, which only bosses leave behind. They last for good, on every class.',
      'Every different epic you find adds 5% Magic Find, for good. Magic Find makes better drops more likely.',
      'Foes is your bestiary. Fill its pages by beating foes, and read there how to handle the ones that beat you.',
    ],
  },
  map: {
    title: 'How runs work',
    lines: [
      'Foes you beat stay down until you start a New Run. That brings back this act’s foes, chests and elites in new places.',
      'You keep your level, gear, quests and Dust.',
    ],
  },
};
