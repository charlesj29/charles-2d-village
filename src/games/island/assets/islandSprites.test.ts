import { POT_STAGES } from '../core/content/gardenerHouse';
import { STOVE_BLAZE_KEY, STOVE_FRAMES } from './paintCabinRoom';
import { VIEW_BOAT_KEY } from './paintLakeView';
import { POT_PLANT_KEY } from './paintJungle';
import { FLAME_FRAMES, LANTERN_FLAMES_KEY } from './paintNellsHalf';
import { STONE_FRAMES, STONES_TURNING_KEY } from './paintMillWorks';
import { TOYS } from '../core/content/familyHouse';
import { TOY_FRAMES, toyKey } from './paintFamilyCorners';
import { INN_HEARTH_FRAME_COUNT, INN_ROOM_KEYS, SOUP_FRAMES, soupKey } from './paintInnRoom';
import { TEA_CUP_FRAMES, teaCupKey } from './paintTeaCorner';
import { stewKey } from './paintFarmTable';
import { MERCHANT_SETUP_FRAMES, MERCHANT_SETUP_KEY } from './paintMerchant';
import { APPLE_FRAME_COUNT, BEE_FRAME_COUNT, ORCHARD_KEYS } from './paintOrchard';
import { NEIGHBOUR_KEYS } from './paintNeighbourProps';
import { describe, expect, it } from 'vitest';
import { OBJECT_KINDS, OBJECT_REGISTRY } from '../core/world/objects';
import { TILE_DEFINITIONS } from '../core/world/tiles';
import { cliffPieceKey } from './paintCliff';
import { SEASONS } from '../core/systems/seasons';
import { LANTERN_PAPERS } from '../core/systems/lakeLanterns';
import { createIslandAtlas, paintIslandSprites } from './islandSprites';
import {
  LAKE_LANTERN_FLICKER,
  LAKE_LANTERN_KEYS,
  LAKE_LANTERN_SHINE_FRAMES,
} from './paintLakeLantern';
import { TILE_PX } from './paint';
import { PLAYER_FRAME_COUNT } from '../core/systems/animation';
import { ANIMAL_FRAME_COUNT } from './paintAnimals';
import { BAKERY_KEYS, BUN_FRAME_COUNT, DOUGH_FRAME_COUNT, OVEN_FRAME_COUNT } from './paintBakery';
import { lightsKey } from './paintLights';
import { FOX_FRAME_COUNT } from './paintFox';
import { DEER_FRAME_COUNT, DEER_VIEWS, deerKey } from './paintDeer';
import { HEDGEHOG_FRAME_COUNT, HEDGEHOG_VIEWS, hedgehogKey } from './paintHedgehog';
import {
  SQUIRREL_CLIMB_FRAMES,
  SQUIRREL_CLIMB_KEY,
  SQUIRREL_FRAME_COUNT,
  SQUIRREL_VIEWS,
  squirrelKey,
} from './paintSquirrel';
import { RABBIT_FRAME_COUNT } from './paintRabbits';
import {
  DUCK_FLY_FRAME_COUNT,
  DUCK_FRAME_COUNT,
  DUCK_KEYS,
  DUCKLING_FRAME_COUNT,
} from './paintDucks';
import { BUTTERFLY_FRAME_COUNT, DRAGONFLY_FRAME_COUNT } from './paintInsects';
import { BIRD_FRAME_COUNT } from './paintBirds';
import { KID_FRAME_COUNT } from './paintPlaymates';
import { DOG_FRAME_COUNT } from './paintPuppy';
import { HEART_FRAMES, HEART_KEY } from './paintPetting';
import { SLEEPING_CAT_FRAME_COUNT, SLEEPING_CAT_KEY } from './paintCat';
import { BROOM_FRAME_COUNT, CHORE_KEYS } from './paintChoreProps';
import { SEASON_TOOL_KEYS } from './paintSeasonTools';
import { DAY_OUT_KEYS } from './paintDaysOut';
import { HARVEST_KEYS } from './paintHarvest';
import { KITE_FRAME_COUNT, KITE_KEYS } from './paintKite';
import { FOOTPRINT_FRAME_COUNT, FOOTPRINT_KEYS, PAW_PRINT_KEY } from './paintFootprints';
import { SKATE_MARK_FRAME_COUNT, SKATE_MARK_KEYS } from './paintSkateMarks';
import { EAVE_LIGHTS_FRAME_COUNT } from './paintEaveLights';
import { FESTIVAL_KEYS } from './paintFestival';
import { FESTIVAL_SEASON_KEYS } from './paintFestivalSeasons';
import { SNOWMAN_KEY, SNOWMAN_STAGES } from './paintSnowman';
import { BOAT_KEYS } from './paintBoat';
import { CRAB_FRAMES, CRITTER_KEYS, OWL_FLYING_FRAMES } from './paintCritters';
import { LAUNDRY_FRAME_COUNT, LAUNDRY_WASH_KEYS } from './paintLaundry';
import { FIRE_FRAME_COUNT } from './paintHearths';
import { FLOWER_FRAME_COUNT } from './paintObjects';
import { NOTICE_POSTER_FRAMES, NOTICE_POSTER_KEY } from './paintNoticeBoard';
import { fenceSpriteKey } from './paintStructures';
import { WATER_FRAME_COUNT } from './paintTiles';
import { SHORE_GLINT_KEY } from './paintShoreFinds';

/** The owl, the frog and the boat: three frames each (the crab has more: it also digs). */
const THREE_FRAME_KEYS: readonly string[] = [
  HARVEST_KEYS.table,
  DAY_OUT_KEYS.easel,
  SHORE_GLINT_KEY,
  ...Object.values(CRITTER_KEYS).filter((key) => key !== CRITTER_KEYS.crab),
  BOAT_KEYS.side,
  BOAT_KEYS.end,
  ...SEASONS.map(stewKey),
];

describe('island sprites', () => {
  const atlas = createIslandAtlas();

  it('has a sprite (or variants) for every tile in the registry', () => {
    for (const tile of TILE_DEFINITIONS) {
      if (tile.underlay !== undefined) continue; // drawn via orientation-specific sprites
      for (const key of atlas.variants(tile.spriteKey)) {
        expect(atlas.has(key), key).toBe(true);
        expect(atlas.frame(key).width).toBe(TILE_PX);
        expect(atlas.frame(key).height).toBe(TILE_PX);
      }
    }
    expect(atlas.has('tile_dock_h')).toBe(true);
    expect(atlas.has('tile_dock_v')).toBe(true);
  });

  it('has a sprite (or variants) for every object kind', () => {
    for (const kind of OBJECT_KINDS) {
      const keys = atlas.variants(OBJECT_REGISTRY[kind].spriteKey);
      for (const key of keys) expect(atlas.has(key), key).toBe(true);
    }
  });

  it('sizes standing sprites to their footprint plus height above it', () => {
    expect(atlas.frame('tree_oak.0')).toMatchObject({ width: 32, height: 32 });
    expect(atlas.frame('tree_pine.0')).toMatchObject({ width: 32, height: 32 });
    expect(atlas.frame('tree_small.0')).toMatchObject({ width: 16, height: 32 });
    expect(atlas.frame('bush.0')).toMatchObject({ width: 16, height: 16 });
    expect(atlas.frame('mailbox')).toMatchObject({ width: 16, height: 24 });
    expect(atlas.frame('cabin')).toMatchObject({ width: 96, height: 80 });
    expect(atlas.frame('tree_giant.0')).toMatchObject({ width: 48, height: 48 });
    expect(atlas.frame('rock.0')).toMatchObject({ width: 16, height: 16 });
  });

  it('has several grass variants so meadows do not repeat', () => {
    expect(atlas.variants('tile_grass').length).toBeGreaterThanOrEqual(4);
  });

  it('paints cast shadows, mist and glows semi-transparent and everything else with hard alpha', () => {
    for (const source of paintIslandSprites()) {
      const alphas = new Set<number>();
      for (const frame of source.frames) {
        for (let i = 3; i < frame.data.length; i += 4) alphas.add(frame.data[i] ?? 0);
      }
      const partial = [...alphas].filter((a) => a > 0 && a < 255);
      const soft = ['shadow_', 'mist_', 'glow_'].some((prefix) => source.key.startsWith(prefix));
      if (soft) expect(partial.length, source.key).toBeGreaterThan(0);
      else expect(partial, source.key).toEqual([]);
    }
  });

  it("animates only water, flowers, characters, the fire, animals, rabbits, the fox, ducks, butterflies, the cat, the broom, the hammer, the knitting, the washing, the sparkler, the owl, the frogs, the crab, the notice poster, the bakery's oven, dough and bun, the inn's hearth and soup, the cups of tea, the bees, the apple, the hearts, the harvest table, the easel, the lake lanterns and footprints, paw prints and skate marks, each with its frame count", () => {
    for (const source of paintIslandSprites()) {
      const isWater = /^tile_(deep_sea|shallow_sea|lake_water|lake_shallow)\./.test(source.key);
      const isFlower = /^flower_(red|yellow|blue|white)$/.test(source.key);
      const isPlayer = source.key.startsWith('player_') || source.key.startsWith('villager_');
      const isFire = /^fireplace(_small)?(_lights)?$/.test(source.key);
      const isAnimal = source.key.startsWith('animal_');
      const isRabbit = source.key.startsWith('rabbit_');
      const isButterfly = source.key.startsWith('butterfly_');
      const isBird = source.key.startsWith('bird_') && !source.key.startsWith('bird_bath');
      const isKid = source.key.startsWith('kid_');
      const ownCount = new Map<string, number>([
        [BAKERY_KEYS.oven, OVEN_FRAME_COUNT],
        [lightsKey(BAKERY_KEYS.oven), OVEN_FRAME_COUNT],
        [INN_ROOM_KEYS.hearth, INN_HEARTH_FRAME_COUNT],
        [lightsKey(INN_ROOM_KEYS.hearth), INN_HEARTH_FRAME_COUNT],
        ...SEASONS.map((season) => [soupKey(season), Object.keys(SOUP_FRAMES).length] as const),
        ...SEASONS.map((s) => [teaCupKey(s), Object.keys(TEA_CUP_FRAMES).length] as const),
        [BAKERY_KEYS.dough, DOUGH_FRAME_COUNT],
        [BAKERY_KEYS.bun, BUN_FRAME_COUNT],
        [STONES_TURNING_KEY, STONE_FRAMES],
        ['iron_stove', STOVE_FRAMES],
        [lightsKey('iron_stove'), STOVE_FRAMES],
        [STOVE_BLAZE_KEY, STOVE_FRAMES],
        [LANTERN_FLAMES_KEY, FLAME_FRAMES],
        [POT_PLANT_KEY, POT_STAGES],
        [VIEW_BOAT_KEY, 2],
        ...TOYS.map((toy) => [toyKey(toy), TOY_FRAMES] as const),
        [MERCHANT_SETUP_KEY, MERCHANT_SETUP_FRAMES],
        [ORCHARD_KEYS.bee, BEE_FRAME_COUNT],
        [ORCHARD_KEYS.apple, APPLE_FRAME_COUNT],
        [DUCK_KEYS.motherFlying, DUCK_FLY_FRAME_COUNT],
        [DUCK_KEYS.ducklingFlying, DUCK_FLY_FRAME_COUNT],
        [CRITTER_KEYS.owlFlying, Object.keys(OWL_FLYING_FRAMES).length],
        [CRITTER_KEYS.owlFlyingEyes, Object.keys(OWL_FLYING_FRAMES).length],
        [NEIGHBOUR_KEYS.hammer, 2],
        [NEIGHBOUR_KEYS.knitting, 2],
        [HEART_KEY, Object.keys(HEART_FRAMES).length],
        ...DEER_VIEWS.map((view) => [deerKey(view), DEER_FRAME_COUNT] as const),
        ...HEDGEHOG_VIEWS.map((view) => [hedgehogKey(view), HEDGEHOG_FRAME_COUNT] as const),
        ...SQUIRREL_VIEWS.map((view) => [squirrelKey(view), SQUIRREL_FRAME_COUNT] as const),
        [SQUIRREL_CLIMB_KEY, SQUIRREL_CLIMB_FRAMES],
      ]).get(source.key);
      if (ownCount) {
        expect(source.frames.length, source.key).toBe(ownCount);
        continue;
      }
      const expected = isWater
        ? WATER_FRAME_COUNT
        : isFlower
          ? FLOWER_FRAME_COUNT
          : isPlayer
            ? PLAYER_FRAME_COUNT
            : isFire
              ? FIRE_FRAME_COUNT
              : isAnimal
                ? ANIMAL_FRAME_COUNT
                : isRabbit
                  ? RABBIT_FRAME_COUNT
                  : isKid
                    ? KID_FRAME_COUNT
                    : source.key.startsWith('dog_')
                      ? DOG_FRAME_COUNT
                      : source.key.startsWith('fox_')
                        ? FOX_FRAME_COUNT
                        : isBird
                          ? BIRD_FRAME_COUNT
                          : isButterfly
                            ? BUTTERFLY_FRAME_COUNT
                            : source.key === DUCK_KEYS.mother
                              ? DUCK_FRAME_COUNT
                              : source.key === DUCK_KEYS.duckling
                                ? DUCKLING_FRAME_COUNT
                                : source.key === SLEEPING_CAT_KEY
                                  ? SLEEPING_CAT_FRAME_COUNT
                                  : source.key === CHORE_KEYS.broom ||
                                      source.key === SEASON_TOOL_KEYS.rake ||
                                      source.key === SEASON_TOOL_KEYS.shovel ||
                                      source.key === SEASON_TOOL_KEYS.can
                                    ? BROOM_FRAME_COUNT
                                    : source.key.startsWith(LAUNDRY_WASH_KEYS.full)
                                      ? LAUNDRY_FRAME_COUNT
                                      : source.key === FESTIVAL_KEYS.sparkler ||
                                          source.key === FESTIVAL_SEASON_KEYS.treeLights ||
                                          source.key === FESTIVAL_KEYS.rocket
                                        ? 2
                                        : source.key.startsWith('dragonfly_')
                                          ? DRAGONFLY_FRAME_COUNT
                                          : source.key === KITE_KEYS.kite
                                            ? KITE_FRAME_COUNT
                                            : [
                                                  ...Object.values<string>(FOOTPRINT_KEYS),
                                                  PAW_PRINT_KEY,
                                                ].includes(source.key)
                                              ? FOOTPRINT_FRAME_COUNT
                                              : (
                                                    Object.values(SKATE_MARK_KEYS) as string[]
                                                  ).includes(source.key)
                                                ? SKATE_MARK_FRAME_COUNT
                                                : source.key === SNOWMAN_KEY
                                                  ? SNOWMAN_STAGES
                                                  : source.key === CRITTER_KEYS.crab
                                                    ? Object.keys(CRAB_FRAMES).length
                                                    : THREE_FRAME_KEYS.includes(source.key)
                                                      ? 3
                                                      : source.key === NOTICE_POSTER_KEY
                                                        ? NOTICE_POSTER_FRAMES.length
                                                        : source.key.endsWith('_eave_lights')
                                                          ? EAVE_LIGHTS_FRAME_COUNT
                                                          : source.key === LAKE_LANTERN_KEYS.lantern
                                                            ? LANTERN_PAPERS * LAKE_LANTERN_FLICKER
                                                            : source.key === LAKE_LANTERN_KEYS.shine
                                                              ? LAKE_LANTERN_SHINE_FRAMES
                                                              : 1;
      expect(source.frames.length, source.key).toBe(expected);
    }
  });

  it('has a rocky ledge piece for every combination of neighbours', () => {
    const sides = ['ledge', 'open'] as const;
    for (const west of sides) {
      for (const east of sides) {
        const key = cliffPieceKey(west, east);
        expect(atlas.variants(key)[0], key).not.toBe(key);
      }
    }
  });

  it('has a fence piece for every connection pattern', () => {
    for (let mask = 0; mask < 16; mask++) {
      const key = fenceSpriteKey(!!(mask & 1), !!(mask & 2), !!(mask & 4), !!(mask & 8));
      expect(atlas.has(key), key).toBe(true);
    }
  });

  it('paints identical pixels every time', () => {
    const first = paintIslandSprites();
    const second = paintIslandSprites();
    expect(second.map((s) => s.frames.map((f) => [...f.data]))).toEqual(
      first.map((s) => s.frames.map((f) => [...f.data])),
    );
  });
});
