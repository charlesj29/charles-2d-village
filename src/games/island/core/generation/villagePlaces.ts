// Where everyone in the village would go on an island that is still being made, so that what is added
// late (the square's flowers, the gardens) leaves their places alone. Pure.
import { createPlaymates } from '../systems/playmates';
import { routinePlaces, roamTiles, type RoutinePlaces } from '../systems/routine';
import { computeBlockedMask } from '../world/collision';
import type { World } from '../world/world';
import type { GenerationContext } from './context';

/** The island as it stands, as the game would see it (to ask where everyone would go). */
function asWorld(context: GenerationContext, spawn: World['spawn']): World | null {
  const { size, seed, terrain, objects, occupancy, cabin, village } = context;
  if (!cabin) return null;
  return {
    seed,
    generationSeed: seed,
    width: size.width,
    height: size.height,
    terrain,
    objects,
    occupancy,
    blocked: computeBlockedMask(size, terrain, objects),
    cabin,
    spawn,
    village,
  };
}

export function placesOn(context: GenerationContext, spawn: World['spawn']): RoutinePlaces | null {
  const world = asWorld(context, spawn);
  return world && routinePlaces(world, roamTiles(world));
}

/** The tiles of the field the kids play in, as the island stands (written out, to compare). */
export function playgroundOn(context: GenerationContext, spawn: World['spawn']): string {
  const { playmates, map } = context.config;
  const world = asWorld(context, spawn);
  const play = world && createPlaymates(world, roamTiles(world), playmates, map.tileSizePx);
  return (play?.playground ?? []).join(' ');
}

/** The same places for everyone, wherever the objects are in the list. */
export function samePlaces(a: RoutinePlaces, b: RoutinePlaces): boolean {
  const written = (places: RoutinePlaces): string =>
    JSON.stringify(places, (key, value: unknown) => (key === 'id' ? undefined : value));
  return written(a) === written(b);
}
