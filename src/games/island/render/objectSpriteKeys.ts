import { isInBounds, toIndex } from '@/shared/engine/grid';
import { hashCoords } from '@/shared/engine/random';
import { GARDEN_BORDER_KEY } from '../assets/paintGarden';
import { hedgeKey } from '../assets/paintHedge';
import { fenceSpriteKey } from '../assets/paintStructures';
import { OBJECT_REGISTRY, type ObjectKind } from '../core/world/objects';
import { NO_OBJECT, type WorldObject } from '../core/world/world';
import { brookSpriteBase, type BrookLayout } from './brookSpriteKeys';

export type ObjectLayout = BrookLayout;

export interface VariantLookup {
  variants: (base: string) => readonly string[];
}

function kindAt(world: ObjectLayout, x: number, y: number): string | undefined {
  if (!isInBounds(world, x, y)) return undefined;
  const id = world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT;
  return id === NO_OBJECT ? undefined : world.objects[id]?.kind;
}

/** Flowers at the foot of a house's front wall: a border of the garden's. */
function underWall(world: ObjectLayout, { kind, x, y }: WorldObject): boolean {
  if (OBJECT_REGISTRY[kind].category !== 'flower') return false;
  const above = kindAt(world, x, y - 1) as ObjectKind | undefined;
  return above !== undefined && OBJECT_REGISTRY[above].category === 'building';
}

/**
 * Which sprite an object uses: fences and hedges pick the piece that connects to
 * their neighbours, flowers under a wall are a garden border, the brook's pieces theirs by the way it runs (see brookSpriteKeys.ts);
 * everything else picks a stable variant by position.
 */
export function objectSpriteKey(
  world: ObjectLayout,
  object: WorldObject,
  atlas: VariantLookup,
): string {
  if (object.kind === 'fence') {
    // A gate counts as fence, so the rails run up to it.
    const isFence = (dx: number, dy: number): boolean => {
      const kind = kindAt(world, object.x + dx, object.y + dy);
      return kind === 'fence' || kind === 'fence_gate' || kind === 'pasture_gate';
    };
    return fenceSpriteKey(isFence(0, -1), isFence(1, 0), isFence(0, 1), isFence(-1, 0));
  }
  if (object.kind === 'hedge') {
    const isHedge = (dx: number, dy: number): boolean =>
      kindAt(world, object.x + dx, object.y + dy) === 'hedge';
    return hedgeKey({ n: isHedge(0, -1), e: isHedge(1, 0), s: isHedge(0, 1), w: isHedge(-1, 0) });
  }
  const base = underWall(world, object)
    ? GARDEN_BORDER_KEY
    : (brookSpriteBase(world, object) ?? OBJECT_REGISTRY[object.kind].spriteKey);
  const keys = atlas.variants(base);
  return keys[hashCoords(object.x, object.y) % keys.length] ?? base;
}
