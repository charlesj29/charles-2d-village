import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { AtlasFrame } from '@/shared/render/atlasLayout';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { CRITTER_KEYS, FROG_FRAMES } from '../assets/paintCritters';
import { RIPPLE_KEYS, SPLASH_KEYS } from '../assets/paintLakeLife';
import { RAIN_RING_KEYS } from '../assets/paintWeather';
import { ISLAND_CONFIG } from '../core/config';
import { wetGround, type GameState } from '../core/game/gameState';
import { FROGS_FROM_WET, frogSpots } from '../core/systems/critterSpots';
import type { World } from '../core/world/world';
import { FROG_SHY, frogLeap } from './frogLeap';
import type { LightingUniforms } from './lighting';
import { createShy, nearestScareTiles, stepShy } from './shyAway';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { GROUND_DECAL_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Each frog's round: a hop at its start, two croaks in the middle (seconds into the round). */
const FROG_ROUND = { base: 6.5, spread: 1.7, apart: 2.1 } as const;
const HOP = { for: 0.45, heightPx: 3 } as const;
const CROAKS = [
  [2.2, 2.6],
  [2.9, 3.3],
] as const;
/** After a hop, a ring spreads on the water beside it for this long. */
const RING_SECONDS = 0.9;
/** It lands this far past the middle of the lake tile beside it (tiles), clear of the curved shore. */
const LEAP_ON_TILES = 0.4;
/** Its feet are this far below the middle of its spot (map px). */
const FEET_PX = 4;
/** A tab left alone comes back with one long frame: count no more than this of it. */
const LONGEST_FRAME_SECONDS = 0.1;

interface LakeFrogsProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Frogs by the lake after rain: croaking, hopping, and leaping into the water when you come near. */
export function LakeFrogs({ world, state, atlas, lighting }: LakeFrogsProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const frogFrame = atlas.frame(CRITTER_KEYS.frog);
  const frogs = useMemo(
    () => frogSpots(world).map((spot) => ({ ...spot, shy: createShy() })),
    [world],
  );
  const waterFrames = useMemo(
    () =>
      new Map<string, AtlasFrame>(
        [...RAIN_RING_KEYS, ...SPLASH_KEYS, ...RIPPLE_KEYS].map((key) => [key, atlas.frame(key)]),
      ),
    [atlas],
  );
  const geometries = useMemo(
    () => ({
      frog: createSpriteGeometry(frogFrame),
      water: new Map([...waterFrames].map(([key, frame]) => [key, createSpriteGeometry(frame)])),
    }),
    [frogFrame, waterFrames],
  );
  const frogMaterials = useMemo(
    () => frogs.map(() => createSpriteMaterial(atlas.texture, lighting)),
    [frogs, atlas, lighting],
  );
  const waterMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.frog.dispose();
      geometries.water.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => frogMaterials.forEach((m) => m.dispose()), [frogMaterials]);
  useEffect(() => () => waterMaterial.dispose(), [waterMaterial]);
  const frogMeshes = useRef<(Mesh | null)[]>([]);
  // Two for each frog: the splash standing on the water, and the ring lying on it.
  const waterMeshes = useRef<(Mesh | null)[]>([]);

  useFrame((_, delta) => {
    /** Puts a water sprite on the lake, its middle (or, standing, its foot) on a map pixel. */
    const onWater = (slot: number, key: string | undefined, x: number, y: number): void => {
      const mesh = waterMeshes.current[slot];
      if (!mesh) return;
      const frame = key ? waterFrames.get(key) : undefined;
      const geometry = key ? geometries.water.get(key) : undefined;
      mesh.visible = frame !== undefined && geometry !== undefined;
      if (!frame || !geometry) return;
      if (mesh.geometry !== geometry) mesh.geometry = geometry;
      const standing = slot % 2 === 0;
      const top = y - (standing ? frame.height - 2 : Math.floor(frame.height / 2));
      mesh.position.set(
        x - Math.floor(frame.width / 2) + frame.width / 2,
        worldYFromMapPx(top) - frame.height / 2,
        standing ? standingSpriteZ(y) : GROUND_DECAL_Z,
      );
    };
    // (No frogs in winter: it snows.)
    const wet = wetGround(state, ISLAND_CONFIG) >= FROGS_FROM_WET;
    frogs.forEach(({ tile: spot, water, shy }, i) => {
      const mesh = frogMeshes.current[i];
      const material = frogMaterials[i];
      if (!mesh || !material) return;
      const shore = { x: (spot.x + 0.5) * tile, y: (spot.y + 0.5) * tile };
      const lake = {
        x: Math.round((water.x + 0.5 + (water.x - spot.x) * LEAP_ON_TILES) * tile),
        y: Math.round((water.y + 0.5 + (water.y - spot.y) * LEAP_ON_TILES) * tile),
      };
      const nearest = nearestScareTiles(state, shore.x, shore.y, tile);
      stepShy(shy, Math.min(delta, LONGEST_FRAME_SECONDS), wet, nearest, FROG_SHY);
      const { frog, splash } = frogLeap(shy, shore, lake);

      const round = FROG_ROUND.base + i * FROG_ROUND.spread;
      const into = (shy.about + i * FROG_ROUND.apart) % round;
      const out = shy.mode === 'out';
      const hopping = out && into < HOP.for;
      const croaking = out && CROAKS.some(([from, to]) => into >= from && into < to);

      const ringAge = (into - HOP.for) / RING_SECONDS;
      const ring =
        out && ringAge >= 0 && ringAge < 1
          ? RAIN_RING_KEYS[Math.floor(ringAge * RAIN_RING_KEYS.length)]
          : undefined;
      const ripple = splash?.ripple != null ? RIPPLE_KEYS[splash.ripple] : undefined;
      onWater(i * 2, splash?.crown != null ? SPLASH_KEYS[splash.crown] : undefined, lake.x, lake.y);
      onWater(i * 2 + 1, ripple ?? ring, lake.x, lake.y);

      mesh.visible = frog !== null;
      if (!frog) return;
      setAnimationFrame(
        material,
        hopping || !out ? FROG_FRAMES.hop : croaking ? FROG_FRAMES.croak : FROG_FRAMES.sit,
      );
      const hop = hopping ? Math.sin((into / HOP.for) * Math.PI) * HOP.heightPx : 0;
      mesh.position.set(
        Math.round(frog.x),
        worldYFromMapPx(Math.round(frog.y - frog.lift - hop) + FEET_PX) + frogFrame.height / 2,
        standingSpriteZ(frog.y),
      );
    });
  });

  return (
    <group>
      {frogs.map((_, i) => (
        <group key={i}>
          <mesh
            ref={(mesh) => {
              frogMeshes.current[i] = mesh;
            }}
            geometry={geometries.frog}
            material={frogMaterials[i]}
            visible={false}
          />
          {[0, 1].map((slot) => (
            <mesh
              key={slot}
              ref={(mesh) => {
                waterMeshes.current[i * 2 + slot] = mesh;
              }}
              geometry={geometries.water.get(RAIN_RING_KEYS[0])}
              material={waterMaterial}
              visible={false}
            />
          ))}
        </group>
      ))}
    </group>
  );
}
