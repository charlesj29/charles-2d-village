// The front doors standing open: for every house with one, its own door swung back into the room (ajar, then
// wide), cut from the house's finished picture, and the glow of the room behind it for after dark. Each is a
// small picture the size of the doorway; `render/HomeDoors` lays it over the house while the door is open.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  getPixel,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { CABIN_DOOR } from './paintCabin';
import { HOUSE_DOORS, type HouseDoor } from './paintHouses';
import { STUDIO_DOOR } from './paintStudio';
import { WINDMILL_DOORWAY } from './paintWindmill';
import { PALETTE } from './palette';

/** A doorway is this wide, and reaches this far left of its middle (`paintHouseTouches.door`). */
export const DOORWAY_WIDTH = 12;
export const DOORWAY_LEFT = 6;

export const OPEN_DOOR_STAGES = ['ajar', 'open'] as const;
export type OpenDoorStage = (typeof OPEN_DOOR_STAGES)[number];
export const openDoorKey = (spriteKey: string, stage: OpenDoorStage): string =>
  `${spriteKey}_door_${stage}`;
export const doorGlowKey = (spriteKey: string, stage: OpenDoorStage): string =>
  `${openDoorKey(spriteKey, stage)}_lights`;

/** How much of the doorway the door itself still fills as it swings back on its hinges (left). */
const LEAF_WIDTH: Readonly<Record<OpenDoorStage, number>> = { ajar: 7, open: 3 };
/** The corners of an arched door are frame: those stay as they are (from either top corner, as it is painted). */
const ARCH_CORNER: readonly (readonly [fromSide: number, down: number])[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [1, 1],
  [0, 2],
];
/** The bakery's awning hangs over the top of its door by so many rows. */
const COVERED_ROWS: Readonly<Record<string, number>> = { house_bakery: 4 };
const FLOOR_ROWS = 3;

/** Every front door that opens, by its building's sprite: the part of it you see (sprite pixels). */
export const FRONT_DOORS: Readonly<Record<string, HouseDoor>> = Object.fromEntries(
  Object.entries<HouseDoor>({
    ...HOUSE_DOORS,
    cabin: CABIN_DOOR,
    studio: STUDIO_DOOR,
    windmill: WINDMILL_DOORWAY,
  }).map(([key, door]) => [key, { ...door, top: door.top + (COVERED_ROWS[key] ?? 0) }]),
);

const ROOM = {
  top: hexToRgba('#2b1a14'),
  wall: hexToRgba('#4a2e22'),
  floor: hexToRgba('#7c5233'),
  board: hexToRgba('#64402a'),
};
const GLOW = {
  top: hexToRgba('#c97a34'),
  wall: hexToRgba('#f0ae52'),
  floor: hexToRgba('#ffd68a'),
  board: hexToRgba('#f2bd68'),
};
const O = PALETTE.wall.outline;
const same = (a: Rgba, b: Rgba): boolean => a.every((v, i) => v === b[i]);
const darker = ([r, g, b, a]: Rgba): Rgba => [
  Math.round(r * 0.72),
  Math.round(g * 0.7),
  Math.round(b * 0.72),
  a,
];

/** What shows of the room, by how far down the doorway (`fromFloor` rows above the step). */
function roomTone(tones: typeof ROOM, x: number, y: number, fromFloor: number): Rgba {
  if (fromFloor <= FLOOR_ROWS) return x % 4 === 3 ? tones.board : tones.floor;
  return y < 3 ? tones.top : tones.wall;
}

/** Stone, not door: beyond the round of its arch or the sides under it. */
const outsideArch = (
  { radius, spring }: NonNullable<HouseDoor['arch']>,
  x: number,
  y: number,
): boolean => Math.hypot(x + 0.5 - DOORWAY_LEFT, Math.min(0, y + 0.5 - spring)) > radius;

/** The doorway with its door swung back, and the glow in it at night. */
function openDoor(
  house: PixelCanvas,
  door: HouseDoor,
  stage: OpenDoorStage,
): { readonly day: PixelCanvas; readonly glow: PixelCanvas } {
  const height = door.bottom - door.top;
  const left = door.x - DOORWAY_LEFT;
  const day = createPixelCanvas(DOORWAY_WIDTH, height);
  const glow = createPixelCanvas(DOORWAY_WIDTH, height);
  const leaf = LEAF_WIDTH[stage];
  const { arch } = door;
  // (A door in a stone ring is that much narrower: the ring stays as it is.)
  const inset = arch ? DOORWAY_LEFT - Math.ceil(arch.radius) : 0;
  const boards = DOORWAY_WIDTH - inset * 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < DOORWAY_WIDTH; x++) {
      const shut = getPixel(house, left + x, door.top + y);
      const fromSide = Math.min(x, DOORWAY_WIDTH - 1 - x);
      const inCorner = ARCH_CORNER.some(([dx, dy]) => dx === fromSide && dy === y);
      if (inCorner && same(shut, O)) continue;
      if (arch && outsideArch(arch, x, door.top + y)) continue;
      if (x < leaf) {
        // The door seen slantwise: its boards squeezed together, in its own shade.
        const from = inset + Math.floor(((x - inset + 0.5) * boards) / (leaf - inset));
        setPixel(day, x, y, darker(getPixel(house, left + from, door.top + y)));
      } else if (x === leaf) {
        setPixel(day, x, y, O);
      } else {
        setPixel(day, x, y, roomTone(ROOM, x, y, height - y));
        setPixel(glow, x, y, roomTone(GLOW, x, y, height - y));
      }
    }
  }
  return { day, glow };
}

/** Every front door, ajar and open, with its glow. */
export function paintOpenDoors(sources: readonly SpriteSource[]): SpriteSource[] {
  const pictures = new Map(sources.map((s) => [s.key, s.frames[0]]));
  return Object.entries(FRONT_DOORS).flatMap(([key, door]) => {
    const house = pictures.get(key);
    if (!house) return [];
    return OPEN_DOOR_STAGES.flatMap((stage) => {
      const { day, glow } = openDoor(house, door, stage);
      return [
        { key: openDoorKey(key, stage), frames: [day] },
        { key: doorGlowKey(key, stage), frames: [glow] },
      ];
    });
  });
}
