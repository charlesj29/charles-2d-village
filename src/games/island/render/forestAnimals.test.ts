import { describe, expect, it } from 'vitest';
import { isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { DEER_FRAMES, deerKey, paintDeerSprites } from '../assets/paintDeer';
import {
  paintSquirrelSprites,
  SQUIRREL_CLIMB_H,
  SQUIRREL_CLIMB_KEY,
} from '../assets/paintSquirrel';
import { paintTreeSprites } from '../assets/paintTrees';
import { ISLAND_CONFIG } from '../core/config';
import { createForestLife } from '../core/game/forestLife';
import { generateValidWorld } from '../core/generation/testUtils';
import type { Squirrel } from '../core/systems/squirrels';
import { squirrelClimbFrame } from './forestAnimalFrames';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const GIANTS = paintTreeSprites().filter((s) => s.key.startsWith('tree_giant'));
/** The leaves may let a pixel or two of it through. */
const SHOWS_AT_MOST = 0.04;

function pictureOf(
  sprites: readonly { key: string; frames: readonly PixelCanvas[] }[],
  key: string,
) {
  const sprite = sprites.find((s) => s.key === key);
  if (!sprite) throw new Error(key);
  return sprite.frames;
}

describe('the animals of the woods, drawn', () => {
  it("a great tree's crown hides the deer in its den, whichever way it stands", () => {
    const world = generateValidWorld(ISLAND_CONFIG.generation.authoringSeed);
    const den = createForestLife(world, new Set(), ISLAND_CONFIG).deerPlaces.dens[0];
    if (!den) throw new Error('no den');
    // (The tree stands on the bottom of the tile its den lies behind.)
    const upPx = (Math.floor(den.y / TILE) + 1) * TILE - den.y;
    expect(GIANTS.length).toBeGreaterThan(0);
    for (const tree of GIANTS.flatMap((s) => s.frames)) {
      for (const view of ['side', 'front', 'back'] as const) {
        const deer = pictureOf(paintDeerSprites(), deerKey(view))[DEER_FRAMES.stand];
        if (!deer) throw new Error('no deer');
        let [all, shows] = [0, 0];
        for (let y = 0; y < deer.height; y++) {
          for (let x = 0; x < deer.width; x++) {
            if (!isOpaqueAt(deer, x, y)) continue;
            all += 1;
            const tx = x - Math.floor(deer.width / 2) + tree.width / 2;
            const ty = tree.height - upPx + 1 - (deer.height - y);
            const inside = tx >= 0 && ty >= 0 && tx < tree.width && ty < tree.height;
            if (!inside || !isOpaqueAt(tree, tx, ty)) shows += 1;
          }
        }
        expect(shows / all, view).toBeLessThanOrEqual(SHOWS_AT_MOST);
      }
    }
  });

  it('a squirrel is whole at the foot of a trunk save for what the leaves hide, and gone at their edge', () => {
    const climb = pictureOf(paintSquirrelSprites(), SQUIRREL_CLIMB_KEY);
    const topRow = (frame: number): number => {
      const picture = climb[frame];
      if (!picture) throw new Error('no frame');
      for (let y = 0; y < picture.height; y++) {
        for (let x = 0; x < picture.width; x++) if (isOpaqueAt(picture, x, y)) return y;
      }
      return picture.height;
    };
    const leavesPx = 12;
    for (const mode of ['up', 'down'] as const) {
      const squirrel = { mode, stridePx: 0, tree: { x: 0, y: 0, leavesPx } } as Squirrel;
      for (let climbPx = 0; climbPx <= leavesPx; climbPx++) {
        const showing = SQUIRREL_CLIMB_H - topRow(squirrelClimbFrame(squirrel, climbPx));
        expect(climbPx + showing).toBeLessThanOrEqual(leavesPx);
      }
      expect(topRow(squirrelClimbFrame(squirrel, leavesPx))).toBe(SQUIRREL_CLIMB_H);
      expect(topRow(squirrelClimbFrame(squirrel, 0))).toBe(SQUIRREL_CLIMB_H - leavesPx);
    }
  });
});
