import type { ClassId, ExtraTransmogId } from '../sim/types';

export interface ClassQuestChapter {
  title: string;
  objective: string;
  kind: 'kills' | 'miniboss' | 'major_boss';
  goal: number;
  doneNote: string;
}

export interface ClassOriginQuest {
  classId: ClassId;
  title: string;
  unlockLevel: number;
  backstory: string;
  offerQuote: string;
  epilogue: string;
  chapters: readonly [ClassQuestChapter, ClassQuestChapter, ClassQuestChapter];
  dustReward: number;
  weaponLookId: ExtraTransmogId;
  weaponLookName: string;
}

export const CLASS_ORIGIN_QUESTS: Record<ClassId, ClassOriginQuest> = {
  hearth_warden: {
    classId: 'hearth_warden',
    title: 'The Lamplighter’s Oath',
    unlockLevel: 5,
    backstory:
      'Before Rowan’s fire, you kept the northern watchtower for the Old Lantern Guild—until a winter gale snapped the signal spire and scattered the guild to the pines.',
    offerQuote:
      '“That sword-stance isn’t self-taught, friend. Old Lantern Guild, weren’t you? Rekindle the oath out on the road, and your blade will remember its starlight.”',
    epilogue:
      'A warm emerald-gold guild sigil flares along your edge. The watchtower may be ash, but the First Watch walks again.',
    chapters: [
      {
        title: 'Chapter I · Recall the Watch',
        objective: 'Defeat 12 foes as Hearth Warden',
        kind: 'kills',
        goal: 12,
        doneNote: 'Your footing comes back like an old song. Next: prove it against a den-keeper.',
      },
      {
        title: 'Chapter II · Clear the Den',
        objective: 'Defeat any Mini-Boss as Hearth Warden',
        kind: 'miniboss',
        goal: 1,
        doneNote: 'The old guild’s blade-work still holds true. One final trial remains.',
      },
      {
        title: 'Chapter III · Reclaim the Starlight',
        objective: 'Defeat Marcus, Bellkeeper Sentinel, or a Deep Kettle Boss (F5+)',
        kind: 'major_boss',
        goal: 1,
        doneNote: 'The Lamplighter’s Oath is fulfilled! Claim your signature weapon look in Quest Log (J).',
      },
    ],
    dustReward: 35,
    weaponLookId: 'tmog_warden_oathblade',
    weaponLookName: 'Oathblade of the First Watch',
  },
  ember_pyromancer: {
    classId: 'ember_pyromancer',
    title: 'The Apprentice Who Burned the Kettle',
    unlockLevel: 5,
    backstory:
      'You were politely asked to leave the Glass Conservatory after an enthusiasm incident turned the Dean’s prized copper tea kettle into a hovering miniature sun.',
    offerQuote:
      '“Wait—you’re the apprentice from the Conservatory notice! Still got soot on your cuffs. Show the woods you can steer that fire, and we’ll forge you a proper sun-kettle staff.”',
    epilogue:
      'A miniature sun-kettle hums cheerfully atop your staff, brewing harmless golden sparks until you point it at trouble.',
    chapters: [
      {
        title: 'Chapter I · Controlled Burn',
        objective: 'Defeat 15 foes as Ember Pyromancer',
        kind: 'kills',
        goal: 15,
        doneNote: 'Not a single eyebrow singed! Time to test your focus on a proper Mini-Boss.',
      },
      {
        title: 'Chapter II · Fire Meets Timber',
        objective: 'Defeat any Mini-Boss as Ember Pyromancer',
        kind: 'miniboss',
        goal: 1,
        doneNote: 'Crisp, clean, and right on target. One towering foe left to graduate.',
      },
      {
        title: 'Chapter III · Tame the Sunfire',
        objective: 'Defeat Marcus, Bellkeeper Sentinel, or a Deep Kettle Boss (F5+)',
        kind: 'major_boss',
        goal: 1,
        doneNote: 'Mastery proven! Claim Dean’s Singed Sun-Kettle Staff in Quest Log (J).',
      },
    ],
    dustReward: 35,
    weaponLookId: 'tmog_pyro_hearthstaff',
    weaponLookName: 'Dean’s Singed Sun-Kettle Staff',
  },
  ironbark_knight: {
    classId: 'ironbark_knight',
    title: 'The Gatekeeper Without a Gate',
    unlockLevel: 5,
    backstory:
      'Your cedar bridge washed away ten floods ago, yet you kept standing watch on the muddy bank out of sheer stubborn habit until Rowan bribed you inside with hot pine tea.',
    offerQuote:
      '“You still check the hinges on empty doorways, don’t you? Take that stubborn heartwood out past the creek, hold the line, and the forest itself will crown your hammer.”',
    epilogue:
      'Fresh golden-oak leaves unfurl around your hammer’s head. Wherever you plant your boots, there is a crossing worth defending.',
    chapters: [
      {
        title: 'Chapter I · Unbroken Bark',
        objective: 'Defeat 15 foes as Ironbark Knight',
        kind: 'kills',
        goal: 15,
        doneNote: 'Steady as a rooted oak. Next: stand firm against a Mini-Boss.',
      },
      {
        title: 'Chapter II · Test the Oak',
        objective: 'Defeat any Mini-Boss as Ironbark Knight',
        kind: 'miniboss',
        goal: 1,
        doneNote: 'Not a step backward. One last giant stands between you and the Heartwood Crest.',
      },
      {
        title: 'Chapter III · Hold the Crossing',
        objective: 'Defeat Marcus, Bellkeeper Sentinel, or a Deep Kettle Boss (F5+)',
        kind: 'major_boss',
        goal: 1,
        doneNote: 'The crossing holds! Claim Living Heartwood Greatmaul in Quest Log (J).',
      },
    ],
    dustReward: 35,
    weaponLookId: 'tmog_knight_worldhammer',
    weaponLookName: 'Living Heartwood Greatmaul',
  },
};

export const CLASS_QUEST_ORDER: readonly ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];
