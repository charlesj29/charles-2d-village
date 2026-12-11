import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { SHORE_FIND_IDS, SHORE_FINDS, type ShoreFindId } from '../content/shore';
import { generateValidWorld } from '../generation/testUtils';
import { loadBakedIsland } from '../world/bakedIsland';
import { isSeaTile, TileId } from '../world/tiles';
import { NO_OBJECT } from '../world/world';
import { createShore, findAt, finds, pickUp, shoreSpots, updateShore } from './shoreFinds';
import { shoreJournal } from './shoreJournal';

const SETTINGS = ISLAND_CONFIG.shore;
const home = loadBakedIsland();
const homeSpots = shoreSpots(home, SETTINGS);

const apart = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

describe('finds on the beach', () => {
  it('wash up only on open sand near the sea, clear of the dock', () => {
    expect(homeSpots.length).toBeGreaterThan(50);
    const docks: { x: number; y: number }[] = [];
    home.terrain.forEach((id, i) => {
      if (id === TileId.Dock) docks.push({ x: i % home.width, y: Math.floor(i / home.width) });
    });
    expect(docks.length).toBeGreaterThan(0);
    for (const spot of homeSpots) {
      const i = toIndex(home, spot.x, spot.y);
      expect(home.terrain[i]).toBe(TileId.Sand);
      expect(home.blocked[i]).toBe(0);
      expect(home.occupancy[i]).toBe(NO_OBJECT);
      for (const dock of docks)
        expect(apart(spot, dock)).toBeGreaterThan(SETTINGS.dockClearanceTiles);
    }
  });

  it('a few each day, spread out, the starfish and the sea glass right by the sea', () => {
    for (let day = 0; day < 40; day++) {
      const laid = finds(homeSpots, day, home.generationSeed, SETTINGS);
      expect(laid).toHaveLength(SETTINGS.findsPerDay);
      laid.forEach((a, i) =>
        laid
          .slice(i + 1)
          .forEach((b) => expect(apart(a, b)).toBeGreaterThanOrEqual(SETTINGS.spacingTiles)),
      );
      for (const find of laid) {
        const spot = homeSpots.find((s) => s.x === find.x && s.y === find.y);
        expect(spot).toBeDefined();
        if (SHORE_FINDS[find.kind].bySea) expect(spot?.bySea).toBe(true);
      }
    }
  });

  it('the bySea spots really have the sea beside them', () => {
    for (const spot of homeSpots.filter((s) => s.bySea)) {
      const sides = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ].map(([dx = 0, dy = 0]) => home.terrain[toIndex(home, spot.x + dx, spot.y + dy)] ?? 0);
      expect(sides.some(isSeaTile)).toBe(true);
    }
  });

  it('are the same for a day and an island, and change with the day', () => {
    const a = finds(homeSpots, 3, home.generationSeed, SETTINGS);
    expect(finds(homeSpots, 3, home.generationSeed, SETTINGS)).toEqual(a);
    expect(finds(homeSpots, 4, home.generationSeed, SETTINGS)).not.toEqual(a);
  });

  it('common shells are common and the cowrie is rare', () => {
    const counts = new Map<ShoreFindId, number>();
    for (let day = 0; day < 400; day++) {
      for (const find of finds(homeSpots, day, home.generationSeed, SETTINGS)) {
        counts.set(find.kind, (counts.get(find.kind) ?? 0) + 1);
      }
    }
    for (const id of SHORE_FIND_IDS) expect(counts.get(id) ?? 0).toBeGreaterThan(0);
    expect(counts.get('cockle') ?? 0).toBeGreaterThan((counts.get('cowrie') ?? 0) * 4);
  });

  it('every generated island has some', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const spots = shoreSpots(generateValidWorld(seed), SETTINGS);
      expect(finds(spots, 0, seed, SETTINGS).length, `seed ${String(seed)}`).toBeGreaterThan(2);
    }
  });

  it('picked up, they go into the journal; a new day brings new ones', () => {
    const shore = createShore(home, SETTINGS);
    updateShore(shore, 0, SETTINGS);
    const [first, second] = shore.finds;
    if (!first || !second) throw new Error('no finds');
    expect(findAt(shore, first)).toBe(first);
    expect(pickUp(shore, first)).toBe(1);
    expect(findAt(shore, first)).toBeNull();
    const same = second.kind === first.kind;
    expect(pickUp(shore, second)).toBe(same ? null : 2); // a kind you have already: not new
    expect(shore.found.get(first.kind)).toBe(same ? 2 : 1);
    const kinds = same ? 1 : 2;
    expect(shoreJournal(shore.found).tally).toBe(`${String(kinds)} of 8 kinds · 2 found`);
    updateShore(shore, 0, SETTINGS);
    expect(shore.finds.filter((f) => f.taken)).toHaveLength(2);
    updateShore(shore, 1, SETTINGS);
    expect(shore.finds.every((f) => !f.taken)).toBe(true);
  });
});

describe("the journal's Shore page", () => {
  it('hides what you have not found, and where the rarest wash up', () => {
    const page = shoreJournal(new Map([['scallop', 2]]));
    expect(page.empty).toBeNull();
    const scallop = page.entries.find((e) => e.id === 'scallop');
    expect(scallop?.title).toBe('Pink Scallop');
    expect(scallop?.line).not.toBeNull();
    const cowrie = page.entries.find((e) => e.id === 'cowrie');
    expect(cowrie?.title).toBe('???');
    expect(cowrie?.where).toMatch(/Hardly ever/);
    expect(page.entries.find((e) => e.id === 'starfish')?.where).toMatch(/water's edge/);
    expect(shoreJournal(new Map()).empty).toMatch(/Nothing found yet/);
  });
});
