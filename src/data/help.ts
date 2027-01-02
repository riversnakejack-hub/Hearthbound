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
      'Press X at any water to cast. Small dips mean nothing. When the float goes right under, click it, or press E or X.',
      'Too early or too late costs you nothing. Every fish can teach you something, and the better you are, the fewer slip off.',
      'Barnaby’s stools and the wandering shoals hold the rare ones. Each act has one fish with a name of its own, and some only bite at night or at low tide.',
    ],
  },
  hunts: {
    title: 'How hunts work',
    lines: [
      'Pick one named elite per act on every run. It gets half again as much health, hits a little harder and learns one more trick.',
      'Beat it for extra Dust and a brass key, on top of what it always drops. An orange dot on the map shows where it is.',
      'A hunt cannot be swapped, but leaving it alone costs nothing.',
      'Every third one makes you a better hunter: 15% more Dust each time, and from rank 3 a second poster on every run.',
    ],
  },
  stall: {
    title: 'How Pemberton’s stall works',
    lines: ['Three rare pieces for your class and one chest key. They change when you start a New Run in this act.', 'For a surprise instead, Rowan still sells mystery relics.'],
  },
  talents: {
    title: 'How talents work',
    lines: [
      'You start with 1 point and get another every 2 levels, plus 1 for the first win over each act boss.',
      'Each branch opens from the top down. There are more talents than points, so a build is a choice.',
      '★ marks a branch’s capstone (level 15), ✺ its mastery (level 21). By the end of Act 3 there is room for two masteries of the three.',
      'Reset is free. Hit the training dummy and click the 🎯 meter to see what each spell really does.',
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
      'Rowan gives the quests in Act 1, Orin in Acts 2 and 3. An ! means a new quest, a ? means your reward is ready.',
      'Gold diamonds on the map show where to go. A gold ring means: search somewhere in here.',
      'If you fall, only the fight you were in starts over. New runs never undo your quests.',
    ],
  },
  forge: {
    title: 'How forging works',
    lines: [
      'Forging makes the gear you are wearing stronger, up to +5. It costs Dust and Sunken Brass, and never fails.',
      'Each forge has a 15% chance of a bonus stat on top.',
      'Brass comes from foes, chests and bosses in Acts 2 and 3.',
    ],
  },
  runes: {
    title: 'How runes work',
    lines: ['A rune adds a special effect to a piece of gear. Runes drop in Acts 2 and 3, from bosses, chests, shrines and, now and then, ordinary foes.', 'Some runes work together: wear both of a pair, in any two pieces, for an extra effect.'],
  },
  relics: {
    title: 'How Mystery Relics work',
    lines: ['Pay Dust for a surprise item in the slot you choose. It always suits your class, and can be very rare. Better gear costs more, so the price grows with your level.'],
  },
  tiers: {
    title: 'How World Tiers work',
    lines: [
      'Cozy: foes keep their own level, and hits are softer while you are under level 8.',
      'Adventurer: foes match your level and hit harder, with better drops and more XP.',
      'Heroic: foes are 2 levels above you. Hop out of everything marked on the ground.',
      'On both, getting hit leaves you off balance: the next hits hurt more and your own healing is weaker for a few seconds. Your flask always works in full.',
      'Want it harder still? Once you have finished an act, the Vow Shrine at camp lets you choose how, and pays for it.',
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
      'Jobs are notes that people pinned up. They fill up as you play. Collect here for Dust and XP. Do not like one? Swap it, as often as you want.',
      'Everything you do for others raises your standing with the camp: jobs, hunts, garden orders, favors, trips and gifts. It never goes down.',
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
      'From level 6 a giant 🌋 walks one of your acts. It waits until you find it, and the next one sets out a day later.',
      'Off the roads stand odd sights. The first visit to each gives a postcard 🖼️, Dust and XP. The Codex counts them for you.',
    ],
  },
};
