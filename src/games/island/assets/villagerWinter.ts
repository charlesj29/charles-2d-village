// The villagers wrapped up for winter, by look: each in a warmer coat colour with a knitted scarf
// (each their own colour, see `winterWear.ts`), and a knitted bobble hat for those whose everyday
// hat is not for the cold. The keeper: a cranberry coat, a green scarf, an oatmeal hat (the straw
// hat stays home). The night owl: a navy pea coat, a red scarf, a mustard hat (for the bucket hat).
// The baker: a brick-red cardigan and a mustard scarf (the chef's hat stays). Old Tom: a tweed
// jacket and a rust scarf (his flat cap stays). The postman: his uniform and cap, with a cream
// scarf. The neighbours keep their
// own hair and headscarf, with a warm scarf each. (The lumberjack has his beanie, and his beard covers
// his collar: he stays as he is.)
import { ANGLER_PARTS } from './anglerParts';
import { BAKER_PARTS } from './bakerParts';
import { FARMER_PARTS } from './farmerParts';
import { FATHER_PARTS } from './fatherParts';
import { GARDENER_PARTS } from './gardenerParts';
import { GRANDMOTHER_PARTS } from './grandmotherParts';
import { MOTHER_PARTS } from './motherParts';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { POSTMAN_PARTS } from './postmanParts';
import { TEA_HOST_PARTS } from './teaHostParts';
import { TOM_PARTS } from './tomParts';
import { VILLAGER_CHARACTERS, type VillagerCharacter } from './villagerParts';
import { winterColours, wrappedUp, type HatFit } from './winterWear';

interface WinterOutfit {
  readonly look: number;
  readonly name: string;
  readonly parts: CharacterParts;
  readonly hat: HatFit | null;
  /** The coat's colours over the everyday palette, then the scarf's and the hat's. */
  readonly coat: Readonly<Record<string, string>>;
  readonly scarf: readonly [string, string];
  readonly knit?: {
    readonly knit: readonly [string, string];
    readonly bobble: readonly [string, string];
  };
}

const CRANBERRY = ['#b8404a', '#86283a'] as const;
const OATMEAL = ['#ece0c4', '#c4b08a'] as const;
const MUSTARD = ['#e4ae40', '#b08024'] as const;
const CREAM = ['#f4f0e2', '#d0c8b0'] as const;

const OUTFITS: readonly WinterOutfit[] = [
  {
    look: 0,
    name: 'farmer in a winter coat',
    parts: FARMER_PARTS,
    hat: 'narrow',
    coat: {
      J: CRANBERRY[0],
      j: CRANBERRY[1],
      b: '#5e3a26',
      p: '#6a5240',
      P: '#4a382a',
    },
    scarf: ['#4c8a3c', '#2f6228'],
    knit: { knit: OATMEAL, bobble: CRANBERRY },
  },
  {
    look: 1,
    name: 'angler in a pea coat',
    parts: ANGLER_PARTS,
    hat: 'wide',
    coat: { J: '#48689e', j: '#304a78', B: '#304a78', w: '#5878ae', W: '#304a78' },
    scarf: ['#d8503c', '#a03828'],
    knit: { knit: MUSTARD, bobble: CREAM },
  },
  {
    look: 2,
    name: 'baker in a cardigan',
    parts: BAKER_PARTS,
    hat: null,
    coat: { G: '#cc6a58', J: '#b4503f', j: '#84342a' },
    scarf: MUSTARD,
  },
  {
    look: 3,
    name: 'Old Tom in a tweed jacket',
    parts: TOM_PARTS,
    hat: null,
    coat: { J: '#9a7852', j: '#6c5238' },
    // (Rust, so it shows against his grey-brown beard.)
    scarf: ['#c8642c', '#94441c'],
  },
  {
    look: 4,
    name: 'postman in a scarf',
    parts: POSTMAN_PARTS,
    hat: null,
    coat: {},
    scarf: CREAM,
  },
  {
    look: 9,
    name: 'mother in a winter cardigan',
    parts: MOTHER_PARTS,
    hat: null,
    coat: { a: '#7a9ab8', A: '#56749a' },
    scarf: CREAM,
  },
  {
    look: 10,
    name: 'father in a winter jacket',
    parts: FATHER_PARTS,
    hat: null,
    coat: { J: '#5c8a5a', j: '#3e6440' },
    scarf: ['#d8503c', '#a03828'],
  },
  {
    look: 11,
    name: 'grandmother in a warm shawl',
    parts: GRANDMOTHER_PARTS,
    hat: null,
    coat: {},
    scarf: ['#f0a0b0', '#c87088'],
  },
  {
    look: 12,
    name: 'gardener in a winter jumper',
    parts: GARDENER_PARTS,
    hat: null,
    coat: { J: '#e0a04a', j: '#b07428' },
    scarf: ['#4c8a8c', '#306266'],
  },
  {
    look: 13,
    name: 'tea house host in a winter robe',
    parts: TEA_HOST_PARTS,
    hat: null,
    coat: {},
    scarf: ['#d84a50', '#a02c3c'],
  },
];

function outfit(o: WinterOutfit): VillagerCharacter | null {
  const everyday = VILLAGER_CHARACTERS[o.look];
  if (!everyday) return null;
  return {
    name: o.name,
    maps: buildCharacterMaps(wrappedUp(o.parts, o.hat)),
    palette: { ...everyday.palette, ...o.coat, ...winterColours(o.scarf, o.knit) },
  };
}

/** Winter outfits, by look (only looks that have one). */
export const VILLAGER_WINTER_COATS: ReadonlyMap<number, VillagerCharacter> = new Map(
  OUTFITS.flatMap((o) => {
    const character = outfit(o);
    return character ? [[o.look, character] as const] : [];
  }),
);
