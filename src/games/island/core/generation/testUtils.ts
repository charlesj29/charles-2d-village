// Helpers shared by generation tests (not imported by production code).
import { ISLAND_CONFIG } from '../config';
import { toIndex } from '@/shared/engine/grid';
import { NO_OBJECT, type World } from '../world/world';
import type { GenerationContext } from './context';
import { generateWorld } from './generateWorld';
import { runGenerationPipeline } from './pipeline';
import { GARDEN_KINDS } from './steps/dressGardens';

export function generateValidWorld(seed: number): World {
  const result = generateWorld(seed, ISLAND_CONFIG);
  if (!result.ok) {
    throw new Error(`Seed ${String(seed)} failed: ${result.issues.map((i) => i.code).join(', ')}`);
  }
  return result.world;
}

/** The full pipeline context of an attempt known to pass validation. */
export function validContext(seed: number): GenerationContext {
  return runGenerationPipeline(generateValidWorld(seed).generationSeed, ISLAND_CONFIG);
}

/** Whether a hedge or something else of a garden (the last thing added to an island) stands here. */
export function isGardenThing(world: World, x: number, y: number): boolean {
  const object = world.objects[world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT];
  return object !== undefined && GARDEN_KINDS.has(object.kind);
}
