// The flock in the far meadow: a few sheep with no fence round them. They graze, rest and sleep as Old Tom's
// animals do (`animals.ts`), on their own piece of grass: in the rain and at night they lie down together
// under their tree. Apart from the farm's animals, so nobody milks, brushes or feeds them. Pure.
import type { Rng } from '@/shared/engine/random';
import { toIndex } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { World } from '../world/world';
import type { Animal } from './animals';
import type { MeadowPlace } from './dayOutPlaces';

/** The sheep of the meadow (none without one), numbered from `firstId`. */
export function createFlock(
  world: World,
  meadow: MeadowPlace | null,
  firstId: number,
  rng: Rng,
  config: IslandConfig,
): Animal[] {
  if (!meadow || !config.animals.enabled || !config.daysOut.enabled) return [];
  const tile = config.map.tileSizePx;
  // (Not where whoever minds them stands.)
  const stands = new Set(meadow.minder.map(({ goal }) => toIndex(world, goal.x, goal.y)));
  const home = new Set(meadow.field.filter((i) => !stands.has(i)));
  const beds = meadow.shelters.filter((i) => home.has(i));
  const centre = (i: number): { x: number; y: number } => ({
    x: ((i % world.width) + 0.5) * tile,
    y: (Math.floor(i / world.width) + 0.5) * tile,
  });
  const { grazerMinRestSeconds, grazerMaxRestSeconds } = config.animals;
  const free = [...home];
  return beds.slice(0, config.daysOut.sheep).map((bed, n) => {
    const [start = bed] = free.splice(rng.int(0, free.length - 1), 1);
    const at = centre(start);
    return {
      id: firstId + n,
      kind: 'sheep',
      ...at,
      previousX: at.x,
      previousY: at.y,
      facing: rng.chance(0.5) ? 'left' : 'right',
      target: null,
      restTime: rng.range(grazerMinRestSeconds, grazerMaxRestSeconds),
      restedFor: 0,
      fleeing: false,
      pose: 'idle',
      tended: false,
      shelter: centre(bed),
      shelters: new Set(beds),
      waited: 0,
      jammed: 0,
      squeezing: 0,
      home,
      den: null,
      hidden: false,
      route: [],
      routeGoal: -1,
      follows: null,
      followOffset: { x: 0, y: 0 },
      chores: [],
      choreFacing: null,
    };
  });
}
