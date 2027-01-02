import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { buildCharacterMaps, PLAYER_PIXEL_MAPS, type CharacterMaps } from './playerFrames';
import { letterColour } from './characterColours';
import { paintLetters } from './paintLetters';
import { EXPLORER_PARTS } from './explorerParts';
import { VILLAGER_CHARACTERS, VILLAGER_RAINCOATS } from './villagerParts';
import { VILLAGER_WINTER_COATS } from './villagerWinter';
import { wrappedUp, winterColours } from './winterWear';
import { PLAYER_HEIGHT, PLAYER_PALETTE, PLAYER_WIDTH } from './playerPixels';
import { SKATE_BLADE_COLOUR, SKATE_BLADE_PIXEL } from './skateLegs';

/** Atlas key of the player's animation strip for a direction (frames in `PLAYER_FRAMES` order). */
export function playerSpriteKey(direction: keyof typeof PLAYER_PIXEL_MAPS): string {
  return `player_${direction}`;
}

/**
 * The explorer in winter: a red knitted scarf, and an orange bobble hat (the cap's colours, so they
 * are still themselves) with a white bobble; the jacket and backpack stay.
 */
export function playerWinterKey(direction: keyof typeof PLAYER_PIXEL_MAPS): string {
  return `player_winter_${direction}`;
}
const PLAYER_WINTER_MAPS: CharacterMaps = buildCharacterMaps(wrappedUp(EXPLORER_PARTS, 'wide'));
const PLAYER_WINTER_PALETTE: Readonly<Record<string, string>> = {
  ...PLAYER_PALETTE,
  ...winterColours(['#d83a30', '#a02820'], {
    knit: ['#f08a24', '#b85414'],
    bobble: ['#fbfbf4', '#d0d4dc'],
  }),
};

/** Turns a character-per-pixel map into a canvas. Throws on unknown characters or wrong sizes. */
export function paintPixelMap(
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
): PixelCanvas {
  if (rows.length !== PLAYER_HEIGHT)
    throw new Error(`Pixel map needs ${String(PLAYER_HEIGHT)} rows`);
  rows.forEach((row, y) => {
    if (row.length !== PLAYER_WIDTH)
      throw new Error(`Row ${String(y)} must be ${String(PLAYER_WIDTH)} pixels`);
  });
  return paintLetters(rows, PLAYER_WIDTH, (letter) =>
    letter === SKATE_BLADE_PIXEL ? hexToRgba(SKATE_BLADE_COLOUR) : letterColour(letter, palette),
  );
}

type Facing = keyof typeof PLAYER_PIXEL_MAPS;
const FACINGS = Object.keys(PLAYER_PIXEL_MAPS) as Facing[];

/** Atlas key of a villager's animation strip (`look` = which of the villager characters). */
export function villagerSpriteKey(look: number, direction: Facing): string {
  return `villager_${String(look)}_${direction}`;
}

/** Atlas key of a villager's rainy-day outfit strip (only looks with a raincoat have one). */
export function villagerRaincoatKey(look: number, direction: Facing): string {
  return `villager_${String(look)}_raincoat_${direction}`;
}

/** True if this look has a rainy-day outfit. */
export const hasRaincoat = (look: number): boolean => VILLAGER_RAINCOATS.has(look);

/** Atlas key of a villager's winter coat strip (only looks with one have it). */
export function villagerCoatKey(look: number, direction: Facing): string {
  return `villager_${String(look)}_coat_${direction}`;
}

/** True if this look has a winter coat. */
export const hasWinterCoat = (look: number): boolean => VILLAGER_WINTER_COATS.has(look);

function strip(
  key: string,
  maps: CharacterMaps,
  direction: Facing,
  palette: Readonly<Record<string, string>>,
): SpriteSource {
  return { key, frames: maps[direction].map((rows) => paintPixelMap(rows, palette)) };
}

/** One villager, standing and facing you: for the pages over the game. */
export function paintVillagerFront(look: number): PixelCanvas | null {
  const character = VILLAGER_CHARACTERS[look];
  const rows = character?.maps.down[0];
  return character && rows ? paintPixelMap(rows, character.palette) : null;
}

export function paintPlayerSprites(): SpriteSource[] {
  const player = FACINGS.map((direction) =>
    strip(playerSpriteKey(direction), PLAYER_PIXEL_MAPS, direction, PLAYER_PALETTE),
  );
  const playerWinter = FACINGS.map((direction) =>
    strip(playerWinterKey(direction), PLAYER_WINTER_MAPS, direction, PLAYER_WINTER_PALETTE),
  );
  // The villagers are their own characters (villagerParts.ts), not recoloured explorers.
  const villagers = VILLAGER_CHARACTERS.flatMap((character, look) =>
    FACINGS.map((direction) =>
      strip(villagerSpriteKey(look, direction), character.maps, direction, character.palette),
    ),
  );
  const raincoats = [...VILLAGER_RAINCOATS].flatMap(([look, character]) =>
    FACINGS.map((direction) =>
      strip(villagerRaincoatKey(look, direction), character.maps, direction, character.palette),
    ),
  );
  const coats = [...VILLAGER_WINTER_COATS].flatMap(([look, character]) =>
    FACINGS.map((direction) =>
      strip(villagerCoatKey(look, direction), character.maps, direction, character.palette),
    ),
  );
  return [...player, ...playerWinter, ...villagers, ...raincoats, ...coats];
}
