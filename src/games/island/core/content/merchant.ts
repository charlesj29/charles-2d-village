// The travelling merchant's words: what lies on the stall (different every season), and what the
// merchant says at it and on the way home. (Their conversations are with everyone's, guidance.ts.)
import type { MerchantSeason } from '../systems/merchant';

/** Looking over the stall while it is open. */
export const WARES: Readonly<Record<MerchantSeason, readonly string[]>> = {
  spring: [
    "The merchant's stall! Seedlings in little pots, and seed packets in every colour.",
    'A pinwheel ticks round in the breeze, and a red-roofed bird house swings from the awning.',
    'The card says: "Plant one, and think of me next spring."',
  ],
  summer: [
    "The merchant's stall! Cold lemonade in tall bottles, and a straw hat for the walk home.",
    'A basket of shells from far beaches. Hold one to your ear: a different sea.',
    'Paper lanterns sway under the awning. The card says: "For long evenings."',
  ],
  autumn: [
    "The merchant's stall! A fat pumpkin, jars of dark honey, and candles for the long nights.",
    'Copper pans hang from the awning, polished till they shine like little suns.',
    'The card says: "Stock up! The boat does not sail in the snow."',
  ],
};
/** While it goes up, and while it is packed away again. */
export const STALL_GOING_UP = 'Boxes, boards and a roll of cloth. The stall is still going up.';
export const STALL_COMING_DOWN =
  'Nearly everything is back in the pack. How does it all fit in there?';

/** The merchant's hello. */
export const MERCHANT_GREETINGS = {
  arriving: 'Good morning! Follow me up to the village: there is plenty to see today.',
  settingUp: 'One moment, one moment! Everything has its place.',
  open: 'Come closer, have a look! Looking costs nothing.',
  packing: 'All packed away before the boat comes. Mind the hat!',
  leaving: 'Back to the boat with me. I will see you next season, with new things!',
} as const;
