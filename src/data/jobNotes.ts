import type { BountyKind } from '../sim/types';

/** A job on the camp's board is a note somebody pinned there: what they want, and what they say when it is done. */
export interface JobNote {
  who: string;
  ask: string;
  thanks: string;
}

export const JOB_NOTES: Record<BountyKind, readonly JobNote[]> = {
  slay_mobs: [
    { who: 'A nervous postman', ask: 'I have letters to deliver and everything out there has teeth. Clear me a path?', thanks: 'Delivered! One was for a boar. He cried.' },
    { who: 'Rowan', ask: 'Something has been at the tea biscuits. I am not naming names. Just go and be stern with a few.', thanks: 'The biscuits are safe. Take two.' },
    { who: 'Tumble', ask: 'I can’t practice juggling while things chase me! Well. I can. It’s just faster.', thanks: 'Four pinecones! For almost a second!' },
  ],
  gather_herbs: [
    { who: 'Rowan', ask: 'The kettle is asking for something green. It gets sulky when I use the dried stuff.', thanks: 'Hear that? That’s a happy kettle.' },
    { who: 'Mrs. Plume', ask: 'For my bad foot. And for soup. Mostly for soup.', thanks: 'The foot is no better, but oh, the soup.' },
    { who: 'A beekeeper', ask: 'My bees want to know what the fuss is about those herbs. Bring some? They won’t stop asking.', thanks: 'They say it’s “fine”. Bees are hard to impress.' },
  ],
  defeat_miniboss: [
    { who: 'A traveling tailor', ask: 'Something with a ★ over its head sat on my wagon. ON it. I would like an apology, or a fight.', thanks: 'The wagon is flat, but my honor is not.' },
    { who: 'Old Nettle', ask: 'A big one is standing in my shortcut. I’m too old to go round and too proud to ask twice.', thanks: 'Ha! I walked right over the spot. Twice.' },
    { who: 'Burr', ask: 'Can you beat one of the BIG ones? I told everybody you could. Please can you?', thanks: 'I KNEW it. I told them. I told them so much.' },
  ],
  open_chest: [
    { who: 'A locksmith', ask: 'Nobody opens chests anymore. They just look at them. Would you? For the craft?', thanks: 'Did it creak? Tell me it creaked.' },
    { who: 'Wick', ask: 'What’s IN them? I have to know. I can’t sleep.', thanks: 'That’s what was in there? Now I can’t sleep for a different reason.' },
  ],
  defeat_marcus: [
    { who: 'The whole camp', ask: 'We took a vote about the rattling at night. It was not close.', thanks: 'So quiet! Somebody already misses it. We are not saying who.' },
  ],
  defeat_bellkeeper: [
    { who: 'Somebody very tired', ask: 'It tolls at three in the morning. And at four past three. Please.', thanks: 'I slept so long that I missed lunch. Thank you.' },
  ],
  defeat_king: [
    { who: 'The harbor folk', ask: 'He wants every lamp on the coast put out. We would like to keep one. All of them, in fact.', thanks: 'The lamps are on. We left one burning for him, too.' },
  ],
  clear_run: [
    { who: 'A mapmaker', ask: 'I can’t draw the place while it keeps biting my pencil. All of it quiet, please. ALL of it.', thanks: 'The finest map I ever made. I drew you on it, very small.' },
    { who: 'Mrs. Plume', ask: 'I am taking forty chicks for a walk. I would like there to be nothing. Nothing at all.', thanks: 'All forty came home. Forty-one, actually. We’re not asking.' },
  ],
  help_travelers: [
    { who: 'Rowan', ask: 'People on the road have small troubles, and small troubles get big overnight. Stop for a couple?', thanks: 'That’s two people who will stop for somebody else tomorrow.' },
    { who: 'Two Toads', ask: '“Help somebody.” “Help ME.” “Help somebody ELSE first.”', thanks: '“That was kind.” “It was MY idea.”' },
  ],
  gather_piles: [
    { who: 'A carpenter', ask: 'I promised a bench to somebody who is already sitting down. Timber, quickly. Sun-Amber if it’s pretty.', thanks: 'Just in time. They hardly noticed.' },
    { who: 'Orin', ask: 'You can’t mend a thing with good intentions. I’ve tried. Bring me something solid.', thanks: 'Solid. That’ll hold longer than I will.' },
  ],
  catch_fish: [
    { who: 'A cat', ask: '(There is only a paw print on this note. It is a very clear paw print.)', thanks: '(Looks at the fish. Looks at you. Allows it.)' },
    { who: 'Hattie', ask: 'I said you could catch three before supper. Hattie doesn’t lose bets, so off you go.', thanks: 'Won it! I’ve got a whole new hat coming.' },
  ],
  beat_named: [
    { who: 'A census clerk', ask: 'Some of the foes have given themselves names. This is causing paperwork. Kindly reduce the list.', thanks: 'Three lines crossed out. I shall sleep like a stamp.' },
  ],
  perfect_hops: [
    { who: 'A dancing teacher', ask: 'Everybody can jump. Hop at the very LAST moment, darling. Ten times. I shall feel it.', thanks: 'I wept. At the seventh, mostly.' },
  ],
  dry_boss: [
    { who: 'Somebody at the well', ask: 'I bet a friend that you can beat a boss without one sip. I bet him my hat. It’s a good hat.', thanks: 'Two hats! I look ridiculous. Thank you.' },
  ],
};
