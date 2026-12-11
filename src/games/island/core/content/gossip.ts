// What villagers pass on when you talk to them: the village's news of the day, in their own words
// (the facts come from the notice board's, see systems/gossip.ts). Short, one page each.
import type { Season } from '../systems/seasons';

export const GOSSIP = {
  festivalTonight: "The festival's tonight! I've been practising my dance steps all week.",
  festivalTomorrow: 'Festival tomorrow night! The baker is making something special, I hear.',
  campfireTonight: 'Campfire on the beach tonight. The best seats by the fire go early!',
  newYearTonight:
    "Happy New Year! We're all going down to the lake tonight to watch the fireworks.",
  rainBeforeTonight: "I do hope this rain clears before tonight's get-together.",
  meteorsTonight: "Shooting stars tonight, the board says. I'll be out looking up!",
  auroraTonight:
    'Northern lights tonight, they say! Green ribbons right across the sky. Wrap up warm.',
  boatComing: "The boat's due at the dock this morning. Always nice to see it come in.",
  boatIn: "The boat's in! Have you been down to the dock to see it?",
  visitor:
    "There's a traveller off the boat today, with a great big backpack. Have you said hello?",
  goldenCarp: 'Word is you caught a golden carp! The whole village is talking about it.',
} as const;

/** On the first day of each season. */
export const FIRST_DAY_GOSSIP: Readonly<Record<Season, string>> = {
  spring: 'First day of spring! Have you seen the blossom coming out?',
  summer: 'Summer at last! Long, warm evenings from here on.',
  autumn: "First day of autumn. The leaves are turning, and there's a chill in the mornings.",
  winter: "Winter's here! Old Tom's hens won't set foot outside in the snow.",
};
