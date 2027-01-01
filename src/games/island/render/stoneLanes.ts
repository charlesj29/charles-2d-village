// How thickly the paths are laid with flagstones: all through the village, thinning out to bare earth
// where a lane leaves it, and a few at every other doorstep. One value per tile (0..1); the shader
// (`groundShader`) blends between them and lays the stones. Worked out from the world as it is, so the
// map file knows nothing of them. Pure.
import { distanceField, EIGHT_DIRECTIONS, toIndex } from '@/shared/engine/grid';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { villageTiles } from '../core/world/village';
import { getDoorFrontTile, type World } from '../core/world/world';

export interface StoneLaneSettings {
  /** How much of a village lane is stone (0..1). */
  readonly village: number;
  /** The last stones lie this far outside the village, and this far from any other door (tiles). */
  readonly fadeTiles: number;
  readonly doorstepTiles: number;
}

/** From `most` down to nothing over `reach` tiles. */
const thinning = (away: number, reach: number, most: number): number =>
  away < 0 ? 0 : most * Math.max(0, 1 - away / reach);

export function stoneLanes(
  world: Pick<World, 'width' | 'height' | 'objects' | 'village'>,
  settings: StoneLaneSettings,
): Float32Array {
  const village = new Set(world.village ? villageTiles(world.village, world) : []);
  const doorsteps = new Set<number>();
  for (const object of world.objects) {
    if (!OBJECT_REGISTRY[object.kind].door) continue;
    const { x, y } = getDoorFrontTile(object);
    doorsteps.add(toIndex(world, x, y));
  }
  const fromVillage = distanceField(world, (i) => village.has(i), EIGHT_DIRECTIONS);
  const fromDoor = distanceField(world, (i) => doorsteps.has(i), EIGHT_DIRECTIONS);
  return Float32Array.from({ length: world.width * world.height }, (_, i) =>
    Math.max(
      thinning(fromVillage[i] ?? -1, settings.fadeTiles, settings.village),
      thinning(fromDoor[i] ?? -1, settings.doorstepTiles, settings.village),
    ),
  );
}
