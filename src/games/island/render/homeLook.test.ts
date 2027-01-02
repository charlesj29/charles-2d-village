import { describe, expect, it } from 'vitest';
import { createRng } from '@/shared/engine/random';
import { layoutAtlas } from '@/shared/render/atlasLayout';
import { getPixel } from '@/shared/render/pixelCanvas';
import { paintIslandSprites } from '../assets/islandSprites';
import {
  DOORWAY_WIDTH,
  FRONT_DOORS,
  OPEN_DOOR_STAGES,
  openDoorKey,
} from '../assets/paintOpenDoors';
import { ISLAND_CONFIG } from '../core/config';
import { OBJECT_REGISTRY, type ObjectKind } from '../core/world/objects';
import { cutToSeen, footOnTheWay, seenThrough } from './doorFigure';
import { createSpriteGeometry } from './spriteGeometry';
import { homeLit, smokePuffs } from './villageNight';
import { atTheDoor, stepWindowShadow } from './windowShadow';

const DOORWAY = { left: 34, right: 46, top: 100, bottom: 118 };
const { villageNight, homeLife } = ISLAND_CONFIG;

describe('stepping through a front door', () => {
  const figureAt = (footY: number) => ({ left: 32, right: 48, top: footY - 24, bottom: footY });

  it('goes up to the sill and over it, and the same way back', () => {
    expect(footOnTheWay(130, 118, 'in', 0)).toBe(130);
    expect(footOnTheWay(130, 118, 'in', 1)).toBeLessThan(118);
    expect(footOnTheWay(130, 118, 'out', 1)).toBe(130);
  });

  it('shows all of them before the wall, and only what is in the doorway once inside', () => {
    expect(seenThrough(figureAt(125), 125, DOORWAY)).toEqual(figureAt(125));
    expect(seenThrough(figureAt(115), 115, DOORWAY)).toEqual({
      left: 34,
      right: 46,
      top: 100,
      bottom: 115,
    });
    expect(seenThrough(figureAt(90), 90, DOORWAY)).toBeNull();
  });

  it('cuts the picture to what is seen, without squeezing it', () => {
    const canvas = { width: 16, height: 24, data: new Uint8ClampedArray(16 * 24 * 4) };
    const frame = layoutAtlas([{ key: 'who', frames: [canvas, canvas] }]).frames.get('who');
    if (!frame) throw new Error('no frame');
    const geometry = createSpriteGeometry(frame);
    const figure = figureAt(115);
    const seen = seenThrough(figure, 115, DOORWAY);
    if (!seen) throw new Error('not seen');
    cutToSeen(geometry, frame, 1, figure, seen);
    const uv = geometry.getAttribute('uv');
    const position = geometry.getAttribute('position');
    const perPx = (frame.u1 - frame.u0) / frame.width;
    expect((uv.getX(1) - uv.getX(0)) / perPx).toBeCloseTo(12);
    expect(position.getX(1) - position.getX(0)).toBe(12);
    expect(uv.getX(0)).toBeGreaterThan(frame.u0 + frame.frameStrideU);
    geometry.dispose();
  });
});

describe('the open doors', () => {
  const sprites = new Map(paintIslandSprites().map((s) => [s.key, s.frames[0]]));

  it('every house with a front door has its door ajar and open, the size of the doorway', () => {
    const houses = (Object.keys(OBJECT_REGISTRY) as ObjectKind[]).filter((k) => FRONT_DOORS[k]);
    expect(houses.length).toBe(Object.keys(FRONT_DOORS).length);
    for (const key of houses) {
      const door = FRONT_DOORS[key];
      for (const stage of OPEN_DOOR_STAGES) {
        const picture = sprites.get(openDoorKey(key, stage));
        expect(picture?.width, key).toBe(DOORWAY_WIDTH);
        expect(picture?.height, key).toBe((door?.bottom ?? 0) - (door?.top ?? 0));
        // (You look in: the right half of the doorway is no longer the door.)
        const house = sprites.get(key);
        if (!picture || !house || !door) throw new Error(key);
        const inside = getPixel(picture, 9, 9);
        expect(inside, key).not.toEqual(getPixel(house, door.x + 3, door.top + 9));
      }
    }
  });
});

describe('a house with somebody at home', () => {
  it('has more smoke from its chimney than an empty one, by day', () => {
    expect(smokePuffs(0.53, villageNight, 1)).toBeGreaterThan(smokePuffs(0.53, villageNight, 0));
    expect(smokePuffs(0.3, villageNight, 0)).toBe(3);
    expect(smokePuffs(0.05, villageNight, 2)).toBe(1);
  });

  it('shows shadows only till its lamp goes out', () => {
    const { spriteKey } = OBJECT_REGISTRY.house_stone;
    expect(homeLit(spriteKey, 0.88, 0, 4, ISLAND_CONFIG)).toBe(true);
    expect(homeLit(spriteKey, 0.94, 0, 4, ISLAND_CONFIG)).toBe(false);
    expect(homeLit(OBJECT_REGISTRY.farmhouse.spriteKey, 0.95, null, 4, ISLAND_CONFIG)).toBe(true);
    expect(homeLit(OBJECT_REGISTRY.farmhouse.spriteKey, 0.99, null, 4, ISLAND_CONFIG)).toBe(false);
  });

  it('moves them from window to window, unhurried, and never through the wall', () => {
    const rng = createRng(1);
    const shadow = atTheDoor();
    const stops = new Set<number>();
    for (let t = 0; t < 120; t += 0.05) {
      const before = shadow.x;
      stepWindowShadow(shadow, 24, 0.05, rng, homeLife);
      expect(Math.abs(shadow.x - before)).toBeLessThanOrEqual(homeLife.shadowPace * 0.05 + 1e-9);
      expect(Math.abs(shadow.x)).toBeLessThanOrEqual(24);
      if (shadow.x === shadow.goal) stops.add(shadow.x);
    }
    expect([...stops].sort((a, b) => a - b)).toEqual([-24, 0, 24]);
  });
});
