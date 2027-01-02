// The villagers: each a character of their own, with their own head (the half of a chibi sprite that
// gives it its identity), build (`characterBodies.ts`), clothes and colours. They share the arm poses
// and the legs' timing, so they plug into the same smooth animation (playerFrames.ts). One pixel per
// letter:
//   . transparent  o outline  s/S/T skin/shade/under a brim  R cheeks  X/i eyes  l/h/H hair
//   L/C/c hat  V/v peak  r/d ribbon or collar  w/W white  G/J/j/D clothes  b/B straps or trim
//   y buttons  a/A apron or shirt  q/p/P legs  K/k shoes  (lights and deep shades: characterColours.ts)
import { ANGLER, ANGLER_IN_RAIN } from './anglerParts';
import { BAKER_PALETTE, BAKER_PARTS } from './bakerParts';
import { FARMER, FARMER_IN_RAIN } from './farmerParts';
import { FATHER } from './fatherParts';
import { GARDENER } from './gardenerParts';
import { GRANDMOTHER } from './grandmotherParts';
import { INNKEEPER } from './innkeeperParts';
import { LUMBERJACK, LUMBERJACK_IN_RAIN } from './lumberjackParts';
import { MERCHANT } from './merchantParts';
import { MOTHER } from './motherParts';
import { buildCharacterMaps, type CharacterMaps } from './playerFrames';
import { POSTMAN, POSTMAN_IN_RAIN } from './postmanParts';
import { TEA_HOST } from './teaHostParts';
import { TOM, TOM_IN_RAIN } from './tomParts';
import { VISITOR } from './visitorParts';

export interface VillagerCharacter {
  readonly name: string;
  readonly maps: CharacterMaps;
  readonly palette: Readonly<Record<string, string>>;
}

/** By look. (The village houses take turns among the first three; Old Tom is the fourth.) */
export const VILLAGER_CHARACTERS: readonly VillagerCharacter[] = [
  FARMER,
  // The night owl, a young angler.
  ANGLER,
  { name: 'baker', maps: buildCharacterMaps(BAKER_PARTS), palette: BAKER_PALETTE },
  TOM,
  POSTMAN,
  LUMBERJACK,
  // Off the boat.
  VISITOR,
  MERCHANT,
  INNKEEPER,
  // The neighbours: the kid's parents, the grandmother, the gardener, the tea house's host.
  MOTHER,
  FATHER,
  GRANDMOTHER,
  GARDENER,
  TEA_HOST,
];

/** Rainy-day outfits, by look. */
export const VILLAGER_RAINCOATS: ReadonlyMap<number, VillagerCharacter> = new Map([
  [0, FARMER_IN_RAIN],
  [1, ANGLER_IN_RAIN],
  [3, TOM_IN_RAIN],
  [4, POSTMAN_IN_RAIN],
  [5, LUMBERJACK_IN_RAIN],
]);
