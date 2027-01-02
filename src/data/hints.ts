/**
 * First-time hints. Each shows once, the first time its thing is near ("place") or true ("moment").
 * Earlier in the list wins when two are due, so what can hurt the hero comes first.
 */
export interface HintDef {
  id: string;
  icon: string;
  title: string;
  text: string;
  /** How close the hero must be. Only for things that stand somewhere. */
  range?: number;
  /** May interrupt a fight. Everything else waits until things are calm. */
  urgent?: boolean;
}

export const HINTS = [
  // In a fight
  { id: 'weak_heal', icon: '💔', title: 'Off balance', text: 'On Adventurer and Heroic, getting hit makes your own healing weaker for a few seconds. Your flask always works in full.', urgent: true },
  { id: 'ground_mark', icon: '⚠️', title: 'Get out of the circle', text: 'A mark on the ground shows where a hit will land. Walk out of it, or press Space to hop clear.', urgent: true },
  { id: 'boss_bite', icon: '🦷', title: 'It is about to bite', text: 'A boss draws back before it bites. Step out of the arc and it snaps at nothing, then takes extra damage for a moment.', urgent: true },
  { id: 'low_health', icon: '🧪', title: 'Running low', text: 'Press Q to drink from your Hearth Flask. Beating foes refills it, the campfire fills it up, and the Flask Well at camp changes what it does.', urgent: true },
  { id: 'mimic', icon: '🦷', title: 'That chest has teeth', text: 'Step out of its leap. While its tongue is stuck it cannot move and takes extra damage.', urgent: true },
  { id: 'first_foe', icon: '⚔️', title: 'Your first fight', text: 'Press 1 to 5 to cast. Your spells go for the nearest foe, and Tab picks the next one.', range: 330, urgent: true },

  // Getting started
  { id: 'moving', icon: '👣', title: 'Welcome to the wood', text: 'Move with W A S D, or hold the right mouse button. Space hops. The gold box on the right always says what to do next.' },
  { id: 'rowan', icon: '🫖', title: 'Kettle-Keeper Rowan', text: 'Press E to talk. Rowan hands out quests, sells mystery relics for Dust, and sets how hard the world is.', range: 210 },
  { id: 'dummy', icon: '🎯', title: 'Training dummy', text: 'It never hits back. Try your spells on it and watch the damage counter on the left.', range: 150 },
  { id: 'vault', icon: '📦', title: 'Campfire Vault', text: 'Press E to store up to 48 items. What you put here is never salvaged or lost.', range: 130 },
  { id: 'orin', icon: '⚒️', title: 'Tinker-Smith Orin', text: 'Press E to make the gear you wear stronger, and to set runes into it. It costs Dust and Sunken Brass, and never fails.', range: 190 },

  // Out in the world
  { id: 'lantern', icon: '🏮', title: 'Road lantern', text: 'Walk past a dark lantern to light it. Lit ones show which paths you have already taken on this run.', range: 250 },
  { id: 'waystone', icon: '✦', title: 'Waystone', text: 'Walk up to it to light it. Then press T, from anywhere, to travel between lit stones. H always takes you home.', range: 300 },
  { id: 'shrine_waves', icon: '🔥', title: 'An old shrine', text: 'Step up to it only when you are ready: two waves of foes come at once. Beat them all for a good reward.', range: 330 },
  { id: 'wayside_shrine', icon: '🙏', title: 'Wayside shrine', text: 'Touch it for a blessing. Most last about a minute, so touch it when there is something to fight.', range: 280 },
  { id: 'merchant', icon: '🛒', title: 'Somebody needs help', text: 'A merchant is being robbed. Drive the robbers off for a thank-you gift. Afterwards the merchant has relics to sell.', range: 520 },
  { id: 'favor', icon: '💬', title: 'Somebody in a small light', text: 'Foes leave you alone in there. Press E to lend a hand: it is quick, costs nothing if it goes wrong, and counts toward the gate.', range: 300 },
  { id: 'thief', icon: '🦝', title: 'Lantern Thief', text: 'It runs, but it stops to giggle. Catch it before it slips away and it drops what it stole.', range: 480 },
  { id: 'herb', icon: '🌿', title: 'Dewleaf', text: 'Walk over it to pick it. It heals you right away and gives a little Dust.', range: 170 },
  { id: 'chest', icon: '🧰', title: 'A chest', text: 'Walk up to open it. The light shows the colour of the best thing inside.', range: 220 },
  { id: 'chest_locked', icon: '🔑', title: 'A locked chest', text: 'Brass chests need a 🔑 from named elites or finished quests. Royal ones need a 👑, which act bosses always have.', range: 240 },
  { id: 'chest_cursed', icon: '☠️', title: 'Cursed chest', text: 'Always holds something rare or better, but opening it springs an ambush. Fill your flask first.', range: 270 },
  { id: 'named_elite', icon: '★', title: 'A named elite', text: 'Much tougher than the rest, with tricks listed under its name. It always drops something good, and it is fine to walk around it.', range: 430 },
  { id: 'giant', icon: '🌋', title: 'A giant out for a walk', text: 'It stamps when you are close, comes walking when you are far, and then rocks fall. Walk out of the marks. It waits for you, for days if need be.', range: 620 },
  { id: 'champions', icon: '✦', title: 'Champions', text: 'A blue name means a stronger foe that hunts with friends. They drop more than ordinary ones.', range: 380 },
  { id: 'portal', icon: '🌀', title: 'A way down', text: 'Press E to go in. Dungeons end in a boss. If you leave, the foes you beat stay beaten.', range: 210 },
  { id: 'locked_portal', icon: '🔒', title: 'Not open yet', text: 'Stand close to see what it is waiting for. The gold box on the right keeps count.', range: 210 },
  { id: 'gate', icon: '🚪', title: 'The sealed gate', text: 'The act boss is behind it. It opens once you have beaten the dungeon bosses and enough foes on this run.', range: 340 },
  { id: 'floodgate', icon: '⚙️', title: 'Floodgate', text: 'Press E to turn the wheel. Two of them drain the way to a hidden vault.', range: 240 },
  { id: 'water', icon: '💧', title: 'Shallow water', text: 'Wading slows you down. Hopping does not, so hop across when something is after you.' },
  { id: 'trap', icon: '💨', title: 'Watch the floor', text: 'These burst on a steady beat. Wait for the burst, then walk over.', range: 210 },
  { id: 'door', icon: '🗝️', title: 'A shut door', text: 'One foe down here carries the key, and another door opens with the stone plates. The gold box tells you which is next.', range: 260 },
  { id: 'plates', icon: '🔔', title: 'Stone plates', text: 'Walk onto a plate to press it. The sign nearby says how this puzzle works, and a wrong step costs nothing.', range: 230 },
  { id: 'cook', icon: '🍲', title: 'Hattie, the camp cook', text: 'Press E to have fish cooked into a meal. One meal at a time, and its bonus lasts until your next New Run.', range: 170 },
  { id: 'fishing', icon: '🎣', title: 'A fishing spot', text: 'Press E to cast. Ignore the small dips, and press E again when the float goes under. Every spot gives three bites per run.', range: 200 },
  { id: 'hunt_board', icon: '📌', title: 'The Hunt Board', text: 'Press E to choose one named elite as Wanted. It gets tougher, and pays Dust and a brass key on top of what it drops.', range: 150 },
  { id: 'stall', icon: '🧺', title: 'Pemberton’s stall', text: 'Press E to see three rare pieces and a chest key, for Dust. He brings new ones on every New Run.', range: 150 },
  { id: 'snail_mount', icon: '🐌', title: 'Mossback the Giant Snail', text: 'Feed Mossback 3 garden crops or Dust treats to win it over. Once befriended, press Z outdoors to ride faster on the roads—foe hits knock you off!', range: 200 },
  { id: 'vow_shrine', icon: '🏮', title: 'The Vow Shrine', text: 'Press E to choose what makes your road harder. Every lantern you light brings better finds, and you can put them out whenever you like.', range: 150 },
  { id: 'market_stall', icon: '🪙', title: 'Your own market stall', text: 'Press E to put out gear you do not need. Somebody buys it after a while, also while you are away, and pays more than salvage does.', range: 150 },
  { id: 'strange_portal', icon: '🫖', title: 'A suspicious kettle stone', text: 'Something absurd is steeping beyond this odd stone. Reach Lv 7 or clear Act 1 to open the Strange Portal!', range: 210 },
  { id: 'treasure_spot', icon: '⛏️', title: 'X marks the spot', text: 'Stand on the X and press E to dig. Somebody else may have had the same map.', range: 260 },

  // Things that just happened
  { id: 'loot', icon: '🎁', title: 'Something dropped', text: 'Walk over loot to pick it up. Its colour shows how rare it is: white, green, blue, then purple.', range: 200 },
  { id: 'upgrade', icon: '▲', title: 'Better gear', text: 'You are carrying something better than what you wear. Press C, then click it to put it on.' },
  { id: 'talent', icon: '🌟', title: 'A talent point', text: 'Press N to spend it. Every choice can be undone for free.' },
  { id: 'morph', icon: '✨', title: 'A spell can change', text: 'Press N and look for the ✦. Each morph gives one spell a new form, and swapping is free.' },
  { id: 'glow', icon: '🏮', title: 'Lantern Glow', text: 'Every foe you beat adds to your Glow, which brings more experience and better drops. Falling in a fight puts it out.' },
  { id: 'dust', icon: '✨', title: 'Hearth Dust', text: 'You have enough for something nice. Spend it on relics at Rowan’s (R) or on enchanting your gear (C).' },
  { id: 'keepsake', icon: '🎗️', title: 'A boss’s keepsake', text: 'Press B and open Upgrades to make your camp better, for good and for every class. Only bosses leave these.' },
  { id: 'bounty', icon: '📜', title: 'Job done', text: 'Press B to collect your Dust and experience. Somebody will have pinned up a new job.' },
  { id: 'auto_dust', icon: '♻️', title: 'A full bag', text: 'Most of it is worse than what you wear. Press C: Auto-Dust turns such finds into Dust by itself. Anything better or special is kept.' },
  { id: 'collectible', icon: '✦', title: 'A special find', text: 'Teal pieces belong to a set and help more the more you wear. Amber ones change how one spell works. Press C to read it.' },
  { id: 'key', icon: '🔑', title: 'A chest key', text: 'It opens one locked chest of its kind. Keys stay with you between runs.' },
  { id: 'map', icon: '🗺️', title: 'A treasure map', text: 'A red X is on your map now. Press C to read the clue again.' },
  { id: 'rune', icon: '🔮', title: 'A rune', text: 'Orin can set it into a weapon, chest piece or trinket. Some runes do more when worn in pairs.' },
  { id: 'blessing', icon: '🌠', title: 'Blessed', text: 'The timer shows how long it lasts. Go and find something to fight.' },
  { id: 'kettle', icon: '☕', title: 'The kettle', text: 'The four cups at the top left change the weather and give a small bonus. Switch whenever you like.' },
  { id: 'nightfall', icon: '🌙', title: 'Nightfall', text: 'The Day button at the top left turns the world dark. Foes hit harder, and good finds come more often. You can switch at any camp.' },
  { id: 'next_tier', icon: '⚔️', title: 'Ready for a real fight?', text: 'On Adventurer, bosses know new tricks and you find far better gear. Ask Rowan at camp whenever you like. Switching back is fine.' },
  { id: 'trips', icon: '🗺️', title: 'Somebody is itching to travel', text: 'Open Cottage (top right), then Trips. Friends go out on their own and come home with things and stories, also while you are away.' },
  { id: 'harbor', icon: '🪵', title: 'Timber for the harbor', text: 'The storm broke the harbor in Act 3. Mend it bit by bit where it stands: every building helps you in all three acts.' },
  { id: 'map_scroll', icon: '🧭', title: 'A map scroll', text: 'It opens a dungeon you know with a rule of its own. Take it to the Deep Kettle at camp and press E. It is used up only when you finish it.' },
  { id: 'old_pot', icon: '🫕', title: 'The Old Pot', text: 'Open Cottage (top right), then Cook. Stir three different things in the pot: some belong together and make something new. A wrong try costs nothing.' },
  { id: 'run_clear', icon: '↻', title: 'A quiet wood', text: 'Most foes are gone. “New Run” under the map brings them all back in new places. You keep everything.' },
] as const satisfies readonly HintDef[];

export type HintId = (typeof HINTS)[number]['id'];

export const HINT_MAP = Object.fromEntries(HINTS.map((h) => [h.id, h])) as Record<HintId, HintDef>;
