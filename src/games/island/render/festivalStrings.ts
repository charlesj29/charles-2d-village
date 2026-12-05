// Where the festival's strings hang: between lamp posts (and the string-light posts) round the plaza, sagging a
// little, with paper lanterns and flags taking turns along them. Pure (map pixels).
import type { TilePoint } from '@/shared/engine/grid';
import type { World, WorldObject } from '../core/world/world';

export interface Hanging {
  readonly x: number;
  readonly y: number;
  /** A lantern (lit) or a flag, and its colour (by index). */
  readonly kind: 'lantern' | 'flag';
  readonly colour: number;
}

export interface FestivalStrings {
  /** Every pixel of string. */
  readonly dots: readonly { readonly x: number; readonly y: number }[];
  readonly hangings: readonly Hanging[];
}

/** Posts this near the well (tiles) can carry a string. */
const NEAR_WELL = 14;
/** A string spans this far across (map pixels), from post to post, rising or falling at most this much. */
const SPAN = { min: 48, max: 192, rise: 64 } as const;
const MAX_STRINGS = 3;
/** Where a string ties on a lamp post: just under the lamp, from the post's tile top-left. */
const LAMP_TIE = { x: 8, y: -5 } as const;
/** ...and on the plaza's string-light posts (their sprite is 48 wide over three tiles). */
const POST_TIES = [
  { x: 2, y: -14 },
  { x: 45, y: -14 },
] as const;
/** Something hangs every this many pixels along a string, lanterns and flags in turn. */
const HANG_EVERY = 8;

interface Tie {
  readonly x: number;
  readonly y: number;
  /** What it is tied to (two ends of one thing never make a string). */
  readonly post: WorldObject;
}

/** Every place near the well a string can be tied to. */
function ties(world: World, well: WorldObject, tile: number): Tie[] {
  const near = (o: WorldObject): boolean =>
    Math.max(Math.abs(o.x - well.x), Math.abs(o.y - well.y)) <= NEAR_WELL;
  return world.objects.filter(near).flatMap((post) => {
    const at = (t: { x: number; y: number }): Tie => ({
      x: post.x * tile + t.x,
      y: post.y * tile + t.y,
      post,
    });
    if (post.kind === 'lamp_post') return [at(LAMP_TIE)];
    if (post.kind === 'string_lights') return POST_TIES.map(at);
    return [];
  });
}

/** Where a string ties on a festival pole (its top, from the pole's tile top-left). */
const POLE_TIE = { x: 8, y: -14 } as const;

export function festivalStrings(
  world: World,
  tile: number,
  colours: number,
  poles: readonly (readonly [TilePoint, TilePoint])[] = [],
): FestivalStrings {
  const well = world.objects.find((o) => o.kind === 'well');
  if (!well) return { dots: [], hangings: [] };
  const all = ties(world, well, tile);
  const across = poles.map(([a, b]) => ({
    a: { x: a.x * tile + POLE_TIE.x, y: a.y * tile + POLE_TIE.y, post: well },
    b: { x: b.x * tile + POLE_TIE.x, y: b.y * tile + POLE_TIE.y, post: well },
  }));
  const middle = { x: (well.x + 1) * tile, y: well.y * tile };
  const pairs: { a: Tie; b: Tie; score: number }[] = [];
  for (const a of all) {
    for (const b of all) {
      const dx = b.x - a.x;
      if (a.post === b.post || dx < SPAN.min || dx > SPAN.max || Math.abs(b.y - a.y) > SPAN.rise)
        continue;
      const score = Math.hypot((a.x + b.x) / 2 - middle.x, (a.y + b.y) / 2 - middle.y);
      pairs.push({ a, b, score });
    }
  }
  pairs.sort((p, q) => p.score - q.score);
  const uses = new Map<Tie, number>();
  const chosen: { a: Tie; b: Tie }[] = [...across];
  for (const pair of pairs) {
    if (chosen.length >= MAX_STRINGS) break;
    if ((uses.get(pair.a) ?? 0) >= 2 || (uses.get(pair.b) ?? 0) >= 2) continue;
    chosen.push(pair);
    uses.set(pair.a, (uses.get(pair.a) ?? 0) + 1);
    uses.set(pair.b, (uses.get(pair.b) ?? 0) + 1);
  }
  const dots: { x: number; y: number }[] = [];
  const hangings: Hanging[] = [];
  chosen.forEach(({ a, b }, s) => {
    const from = a;
    const to = b;
    const length = to.x - from.x;
    const sag = 4 + length / 16;
    for (let i = 0; i <= length; i++) {
      const t = i / length;
      const y = Math.round(from.y + (to.y - from.y) * t + sag * 4 * t * (1 - t));
      dots.push({ x: from.x + i, y });
      if (i > 0 && i < length && i % HANG_EVERY === 0) {
        const n = i / HANG_EVERY + s;
        hangings.push({
          x: from.x + i,
          y: y + 1,
          kind: n % 2 === 0 ? 'lantern' : 'flag',
          colour: n % colours,
        });
      }
    }
  });
  return { dots, hangings };
}
