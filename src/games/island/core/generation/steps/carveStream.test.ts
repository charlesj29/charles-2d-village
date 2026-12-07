import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { loadBakedIsland } from '../../world/bakedIsland';
import { isLakeTile, TileId } from '../../world/tiles';
import { runGenerationPipeline } from '../pipeline';
import { generateValidWorld } from '../testUtils';

const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

describe('carveStream', () => {
  it('lays the baked island its brook: from a spring by the pines, over the trail, to the lake', () => {
    const world = loadBakedIsland();
    const at = (kind: string): { x: number; y: number } | undefined =>
      world.objects.find((o) => o.kind === kind);
    expect(at('brook_spring')).toMatchObject({ x: 43, y: 22 });
    expect(at('footbridge')).toMatchObject({ x: 39, y: 22 });
    expect(at('brook_inlet')).toMatchObject({ x: 29, y: 39 });
  });

  it('gives most islands a brook, always crossing a trail and reaching the lake', () => {
    const worlds = SEEDS.map(generateValidWorld);
    const withBrook = worlds.filter((w) => w.objects.some((o) => o.kind === 'brook_spring'));
    expect(withBrook.length).toBeGreaterThan(SEEDS.length / 2);
    for (const world of withBrook) {
      const bridge = world.objects.find((o) => o.kind === 'footbridge');
      const inlet = world.objects.find((o) => o.kind === 'brook_inlet');
      expect(bridge && world.terrain[toIndex(world, bridge.x, bridge.y)]).toBe(TileId.Path);
      expect(inlet && isLakeTile(world.terrain[toIndex(world, inlet.x, inlet.y)] ?? 0)).toBe(true);
    }
    // (Thirty whole islands: about 10 s alone, but three times that with the full suite running.)
  }, 60_000);

  it('lays none when it is switched off', () => {
    const config = { ...ISLAND_CONFIG, stream: { ...ISLAND_CONFIG.stream, enabled: false } };
    const context = runGenerationPipeline(ISLAND_CONFIG.generation.authoringSeed, config);
    expect(context.objects.some((o) => o.kind.startsWith('brook'))).toBe(false);
  });
});
