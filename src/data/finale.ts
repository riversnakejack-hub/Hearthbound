import type { ActEnding, ActId, FinaleBeatId } from '../sim/types';

export interface FinaleLine {
  speaker: 'rowan' | 'orin';
  text: string;
}

export interface FinaleCard {
  crest: string;
  title: string;
  nextLabel: string;
  nextTitle: string;
  /** The first is drawn as the main button. */
  choices: readonly { id: ActEnding; label: string }[];
  /** Said to heroes below `level`. */
  notReady?: { level: number; hint: string };
  hint: string;
  /** What changes when the boss falls again. */
  again: Pick<FinaleCard, 'crest' | 'title' | 'choices' | 'hint'>;
}

export interface FinaleScript {
  /** Lines by the fire, shown one at a time and advanced by the player. */
  lines: Partial<Record<FinaleBeatId, FinaleLine>>;
  /** Unspoken narration over the scene. */
  captions: Partial<Record<FinaleBeatId, string>>;
  card: FinaleCard;
}

export const FINALE_SCRIPTS: Record<ActId, FinaleScript> = {
  1: {
    lines: {
      rowan_thanks: {
        speaker: 'rowan',
        text: '“Hear that? …No, nor do I. First quiet night this wood has had in years. Sit down, traveler. The kettle’s on.”',
      },
      rowan_worry: {
        speaker: 'rowan',
        text: '“Every lantern on the road just lit itself, though. They only do that when something calls to them.”',
      },
      rowan_bell: {
        speaker: 'rowan',
        text: '“That’s the Bellkeeper’s bell. It sank with the old ruins before I was born… so who’s down there ringing it?”',
      },
    },
    captions: {
      lanterns: 'One by one, the road lanterns wake.',
      bell: 'Far to the east, beneath the water, a bell tolls.',
    },
    card: {
      crest: 'Act 1 Complete',
      title: 'Misty Pinewood is quiet again',
      nextLabel: 'The bell is calling',
      nextTitle: 'Act 2: Sunken Lantern Ruins',
      choices: [
        { id: 'travel', label: 'Continue to Act 2' },
        { id: 'farm', label: 'Keep farming Act 1' },
      ],
      // Act 2's first foes are level 11
      notReady: {
        level: 10,
        hint: 'Foes in Act 2 start at level 11. Another run or two of Act 1 first will make it a fairer fight.',
      },
      hint: 'Farming starts a fresh run with new foes and loot. You can sail to Act 2 anytime from Acts (M).',
      again: {
        crest: 'Marcus falls again',
        title: 'The sanctum is quiet, for now',
        choices: [
          { id: 'farm', label: 'Start a fresh run' },
          { id: 'travel', label: 'Sail to Act 2' },
          { id: 'stay', label: 'Stay here' },
        ],
        hint: 'Loot on the ground comes with you if you leave. Staying keeps this run as it is.',
      },
    },
  },
  2: {
    lines: {
      orin_quiet: {
        speaker: 'orin',
        text: '“Eleven years I’ve slept with that bell in my ears. Listen to it, not ringing. I don’t know how I’m supposed to nod off.”',
      },
      rowan_clock: {
        speaker: 'rowan',
        text: '“So that’s who was down there. Nobody. Just a clock that was never told it could stop, calling home a town that had already gone.”',
      },
      orin_light: {
        speaker: 'orin',
        text: '“That’s the Sea-Glass Lighthouse. My crew went home by that light, and it’s been dark ever since. …So who’s gone and lit it?”',
      },
    },
    captions: {
      lanterns: 'The water lets go of the old town, and its lanterns come up one by one.',
      lighthouse: 'Far across the bay, a light sweeps over the water.',
    },
    card: {
      crest: 'Act 2 Complete',
      title: 'The sunken bell rests silent',
      nextLabel: 'The coast beacon calls',
      nextTitle: 'Act 3: Amber Tidecoast',
      choices: [
        { id: 'travel', label: 'Sail to Act 3' },
        { id: 'farm', label: 'Keep farming Act 2' },
        { id: 'stay', label: 'Stay at the pier' },
      ],
      notReady: {
        level: 20,
        hint: 'Foes along Amber Tidecoast start at level 21. Another run or two of Act 2 makes for smooth sailing.',
      },
      hint: 'Farming starts a fresh run with new foes and loot. You can sail between all three acts anytime from Acts (M).',
      again: {
        crest: 'The Bellkeeper winds down again',
        title: 'The belfry falls silent',
        choices: [
          { id: 'travel', label: 'Sail to Act 3' },
          { id: 'farm', label: 'Start a fresh run' },
          { id: 'stay', label: 'Stay here' },
        ],
        hint: 'Loot on the ground comes with you if you leave. Staying keeps this run as it is.',
      },
    },
  },
  3: {
    lines: {
      orin_quiet: {
        speaker: 'orin',
        text: '“Look up there—steady gold all the way past the breakwater! Not a single flicker out of place. My old crew would weep to see that lens turning again.”',
      },
      rowan_clock: {
        speaker: 'rowan',
        text: '“Three roads lit, from misty pinewood to sunken bell to golden sea. Not a bad week’s work, traveler. Kettle’s fresh and the tide is kind.”',
      },
      orin_light: {
        speaker: 'orin',
        text: '“Old Barnacle King finally gave up the crown—and look, the harbor ships are answering our beam. Wherever the sea carries us next, we’ve got a proper beacon home.”',
      },
    },
    captions: {
      lanterns: 'Harbor lanterns kindle along the sea-wall, reflecting gold across the tide.',
      lighthouse: 'The Great Amber Lighthouse sweeps a warm, unbroken beam across the bay.',
    },
    card: {
      crest: 'Act 3 Complete',
      title: 'The Great Amber Lighthouse shines again',
      nextLabel: 'All Three Acts Complete',
      nextTitle: 'Endgame · Deep Kettle, Boss Rush & Coastal Hunts',
      choices: [
        { id: 'farm', label: 'Keep farming Act 3' },
        { id: 'travel', label: 'Return to Act 1 Camp' },
        { id: 'stay', label: 'Stay at Lanternkeep Harbor' },
      ],
      hint: 'Unlocked Coastal Sun-Balcony & Barnacle King’s Lighthouse Crown trophy! Sail to any act anytime via Acts (M).',
      again: {
        crest: 'The Old Barnacle King bows again',
        title: 'The lighthouse beam holds steady',
        choices: [
          { id: 'farm', label: 'Start a fresh run' },
          { id: 'travel', label: 'Return to Act 1 Camp' },
          { id: 'stay', label: 'Stay here' },
        ],
        hint: 'Loot on the ground comes with you if you leave. Staying keeps this run as it is.',
      },
    },
  },
};
