// What villagers pass on when you talk to them: the village's news of the day, in their own words
// (the facts come from the notice board's, see systems/gossip.ts). Short, one page each.
import type { SniffedKind } from '../systems/foxWays';
import type { Season } from '../systems/seasons';

export const GOSSIP = {
  festivalTonight: "The festival's tonight! I've been practising my dance steps all week.",
  festivalTomorrow: 'Festival tomorrow night! The baker is making something special, I hear.',
  campfireTonight: 'Campfire on the beach tonight. The best seats by the fire go early!',
  newYearTonight:
    "Happy New Year! We're all going down to the lake tonight to watch the fireworks.",
  lanternsTonight:
    "Last evening of summer! We're setting lanterns on the lake tonight, to see it off. Do come!",
  rainBeforeTonight: "I do hope this rain clears before tonight's get-together.",
  meteorsTonight: "Shooting stars tonight, the board says. I'll be out looking up!",
  auroraTonight:
    'Northern lights tonight, they say! Green ribbons right across the sky. Wrap up warm.',
  seaGlowsTonight:
    'The sea glows on nights like this! Go down to the beach after dark and watch the waves.',
  boatComing: "The boat's due at the dock this morning. Always nice to see it come in.",
  boatIn: "The boat's in! Have you been down to the dock to see it?",
  visitor:
    "There's a traveller off the boat today, with a great big backpack. Have you said hello?",
  merchantComing:
    'The merchant is on the morning boat! There is always something new on that stall.',
  merchantHere: 'Have you seen the striped awning? The merchant is only here for the day!',
  goldenCarp: 'Word is you caught a golden carp! The whole village is talking about it.',
  innTonight: "It's music night at the Sleepy Fox. Come early if you want the chair by the fire!",
  innInRain:
    'What weather! Half the village is at the Sleepy Fox by now. There is soup on the fire.',
  cocoa: 'Cold hands? There is hot cocoa by the rink. Go on, help yourself, everyone does!',
  harvestToday: "It's harvest table day! Come and sit with us, and bring an appetite.",
  harvestTomorrow: "Tomorrow we carry the long table out. I'm still deciding what to bring!",
  applesRipe:
    "Old Tom's apples are ripe! Pick one, he says, that's what they're for. Mind the hives.",
  picnic: "It's picnic weather! Come and find us under the trees this afternoon.",
  foxAbout: 'Something crept about in the dark last night. A fox, I think! Shy things, they are.',
  foxPrints: 'Have you seen the little paw prints in the snow? Follow them, and see where they go!',
} as const;

/** The morning after a fox stopped for a sniff at one of the village's things. */
export const FOX_SNIFFED: Readonly<Record<SniffedKind, string>> = {
  house_bakery: 'Something was sniffing round the bakery last night. After the crumbs, I bet!',
  market_stall: 'Something was sniffing round the market stall last night. A fox, if you ask me.',
  well: 'Something was sniffing round the well last night. A thirsty fox, I should think.',
  post_office:
    'Something was sniffing round the post office last night. Not posting a letter, surely!',
  notice_board:
    'Something was sniffing round the notice board last night. Can foxes read, I wonder?',
};

/** On the first day of each season. */
export const FIRST_DAY_GOSSIP: Readonly<Record<Season, string>> = {
  spring: 'First day of spring! Have you seen the blossom coming out?',
  summer: 'Summer at last! Long, warm evenings from here on.',
  autumn: "First day of autumn. The leaves are turning, and there's a chill in the mornings.",
  winter: "Winter's here! Old Tom's hens won't set foot outside in the snow.",
};
