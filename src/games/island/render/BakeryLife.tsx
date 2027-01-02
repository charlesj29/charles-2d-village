import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BAKERY_KEYS, DOUGH_FRAME_COUNT } from '../assets/paintBakery';
import { COUNTER_LOAVES } from '../assets/paintBakeryShop';
import { STEAM_KEYS } from '../assets/paintSmoke';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { bakerCarries, bakerJob, bakerWorkingAt } from '../core/systems/bakerShift';
import { OBJECT_REGISTRY, type ObjectKind } from '../core/world/objects';
import type { World } from '../core/world/world';
import { useIslandUiStore } from '../state';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { RoomWorker } from './RoomWorker';
import { createSpriteGeometry } from './spriteGeometry';
import {
  createMistMaterial,
  createSpriteMaterial,
  setAnimationFrame,
  setMistOpacity,
} from './spriteMaterial';
import { wispAt } from './steamWisps';
import { GROUND_DECAL_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** What the baker takes to the oven, and brings from it. */
const TRAYS = { dough: BAKERY_KEYS.doughTray, bread: BAKERY_KEYS.breadTray } as const;
const LOADS = Object.values(TRAYS);
/** The dough on the table (from its sprite's top-left), and how long each fold shows. */
const DOUGH_AT = { x: 17, y: 4 } as const;
const FOLD_SECONDS = 0.32;
/** Two curls of steam over each warm loaf on the counter. */
const WISPS_PER_LOAF = 2;
const RISE_PX = 8;
const LOAF_MIDDLE_PX = 3;
const IN_FRONT = 0.003;
/** The glow lies on the floor, over the tiles and the rug, under anything standing. */
const GLOW_Z = GROUND_DECAL_Z + 0.1;

interface BakeryLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Where a piece of furniture's sprite starts (map px), and its depth. */
function spriteCorner(
  world: World,
  atlas: SpriteAtlas,
  kind: ObjectKind,
): { left: number; top: number; bottom: number; z: number } | null {
  const object = world.objects.find((o) => o.kind === kind);
  if (!object) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const { footprint, spriteKey } = OBJECT_REGISTRY[kind];
  const frame = atlas.frame(spriteKey);
  const bottom = (object.y + footprint.height) * tile;
  const left = (object.x + footprint.width / 2) * tile - frame.width / 2;
  return { left, top: bottom - frame.height, bottom, z: standingSpriteZ(bottom) + IN_FRONT };
}

/**
 * The bakery's moving parts: the baker at work, the dough being kneaded, steam over the loaves on
 * the counter and the oven's glow on the floor (strongest in the dark).
 */
export function BakeryLife({ world, state, atlas, lighting }: BakeryLifeProps): JSX.Element {
  const { shift } = state.bakery;
  const carries = useCallback((): string | null => {
    const load = shift && bakerCarries(shift);
    return load ? TRAYS[load] : null;
  }, [shift]);
  const geometries = useMemo(
    () => ({
      dough: createSpriteGeometry(atlas.frame(BAKERY_KEYS.dough)),
      glow: createSpriteGeometry(atlas.frame(BAKERY_KEYS.glow)),
      steam: STEAM_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    }),
    [atlas],
  );
  const materials = useMemo(
    () => ({
      dough: createSpriteMaterial(atlas.texture, lighting),
      steam: createSpriteMaterial(atlas.texture, lighting),
      glow: createMistMaterial(atlas.texture, DAYLIGHT),
    }),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.dough.dispose();
      geometries.glow.dispose();
      geometries.steam.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(
    () => () => {
      materials.dough.dispose();
      materials.steam.dispose();
      materials.glow.dispose();
    },
    [materials],
  );
  const places = useMemo(() => {
    const table = spriteCorner(world, atlas, 'dough_table');
    const counter = spriteCorner(world, atlas, 'bakery_counter');
    const oven = spriteCorner(world, atlas, 'brick_oven');
    const wisps = counter
      ? COUNTER_LOAVES.xs.flatMap((x) =>
          Array.from({ length: WISPS_PER_LOAF }, (_, i) => ({
            x: counter.left + x + LOAF_MIDDLE_PX,
            y: counter.top + COUNTER_LOAVES.top,
            z: counter.z,
            phase: (i / WISPS_PER_LOAF + x * 0.13) % 1,
          })),
        )
      : [];
    return { table, oven, wisps };
  }, [world, atlas]);
  const dough = useRef<Mesh>(null);
  const steam = useRef<(Mesh | null)[]>([]);
  const doughFrame = atlas.frame(BAKERY_KEYS.dough);
  const steamFrame = atlas.frame(STEAM_KEYS[0]);
  const glowFrame = atlas.frame(BAKERY_KEYS.glow);

  useFrame(({ clock }) => {
    const now = clock.elapsedTime;
    const { glowByDay, glowAtNight, glowFlicker } = ISLAND_CONFIG.bakery;
    const calm = useIslandUiStore.getState().reduceMotion;
    const flicker = calm ? 1 : 1 + glowFlicker * Math.sin(now * 9) * Math.sin(now * 3.1);
    const lit = glowByDay + (glowAtNight - glowByDay) * lighting.uLightsOn.value;
    setMistOpacity(materials.glow, lit * flicker);
    if (dough.current && places.table) {
      // (It has gone into the oven with the baker, till they come round again.)
      dough.current.visible = !shift || shift.body.hidden || bakerJob(shift) !== 'oven';
      const kneading = shift !== null && bakerWorkingAt(shift, 'knead');
      setAnimationFrame(
        materials.dough,
        kneading ? Math.floor(now / FOLD_SECONDS) % DOUGH_FRAME_COUNT : 0,
      );
      const { left, top, z } = places.table;
      placeTopLeft(dough.current, doughFrame, left + DOUGH_AT.x, top + DOUGH_AT.y, z);
    }
    places.wisps.forEach((origin, i) => {
      const mesh = steam.current[i];
      if (!mesh) return;
      const wisp = wispAt(now, origin.phase, RISE_PX);
      mesh.visible = wisp !== null;
      if (!wisp) return;
      mesh.geometry = geometries.steam[wisp.shape] ?? mesh.geometry;
      const top = origin.y - steamFrame.height - wisp.risePx;
      placeTopLeft(mesh, steamFrame, origin.x, top, origin.z);
    });
  });

  return (
    <group>
      {places.oven && (
        <mesh
          geometry={geometries.glow}
          material={materials.glow}
          position={[
            places.oven.left + glowFrame.width / 2,
            worldYFromMapPx(places.oven.bottom) - glowFrame.height / 2,
            GLOW_Z,
          ]}
        />
      )}
      <mesh ref={dough} geometry={geometries.dough} material={materials.dough} visible={false} />
      {places.wisps.map((_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            steam.current[i] = mesh;
          }}
          geometry={geometries.steam[0]}
          material={materials.steam}
          visible={false}
        />
      ))}
      {shift && (
        <RoomWorker
          body={shift.body}
          loads={LOADS}
          carries={carries}
          state={state}
          atlas={atlas}
          lighting={lighting}
        />
      )}
    </group>
  );
}
