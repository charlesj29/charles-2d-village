import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { LIGHT_POOL_KEYS } from '../assets/paintGround';
import { ISLAND_CONFIG } from '../core/config';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { VILLAGE_HOUSE_KINDS } from '../core/world/village';
import type { World } from '../core/world/world';
import { lanternThresholds } from './dawnAndDusk';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createMistMaterial, setMistOpacity } from './spriteMaterial';
import { isHouseAsleep } from './villageNight';
import { GROUND_DECAL_Z, worldYFromMapPx } from './worldSpace';

/** Over flat decorations, under anything standing (like the campfire's glow). */
const POOL_Z = GROUND_DECAL_Z + 0.1;
/** How strong the pools are in full dark (the lamps' a little stronger than the windows'). */
const LAMP_OPACITY = 1;
const WINDOW_OPACITY = 0.85;
/** A lamp's pool lies round its foot; a building's just in front of it (map pixels). */
const LAMP_POOL_BELOW = -3;
const WINDOW_POOL_BELOW = 7;

/** What lights the ground under it: the lamp posts, and the lantern in the flower arch. */
const LAMPS: ReadonlySet<string> = new Set(['lamp_post', 'arch_top']);

interface LightPoolsProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /** The time of day the scene shows (the village houses go dark one by one at night). */
  readonly sceneTime: () => number;
}

/**
 * Warm light on the ground at night: a pool round the foot of every lamp post (lit when the lamp
 * comes on, one by one from the well outwards), and in front of every building with lit windows
 * (the village houses' going out when they go to bed).
 */
export function LightPools({ world, atlas, lighting, sceneTime }: LightPoolsProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const lamps = useMemo(() => world.objects.filter((o) => LAMPS.has(o.kind)), [world]);
  const lampSpots = useMemo(
    () => lamps.map((o) => ({ x: (o.x + 0.5) * tile, y: worldYFromMapPx((o.y + 1) * tile) })),
    [lamps, tile],
  );
  const thresholds = useMemo(() => {
    const well = world.objects.find((o) => o.kind === 'well');
    const from = well ?? world.village?.gate;
    const origin = from
      ? { x: (from.x + 1) * tile, y: worldYFromMapPx((from.y + 0.5) * tile) }
      : { x: 0, y: 0 };
    return lanternThresholds(lampSpots, origin, ISLAND_CONFIG.lanterns);
  }, [world, lampSpots, tile]);
  const buildings = useMemo(() => {
    const lit = world.objects.filter((o) => {
      const definition = OBJECT_REGISTRY[o.kind];
      return definition.litAtNight === true && definition.category === 'building';
    });
    // The village houses go to bed in turn, left to right (as their windows do).
    const houses = lit
      .filter((o) => VILLAGE_HOUSE_KINDS.includes(o.kind))
      .sort((a, b) => a.x - b.x);
    return lit.map((o) => {
      const { width, height } = OBJECT_REGISTRY[o.kind].footprint;
      const order = houses.indexOf(o);
      return {
        x: (o.x + width / 2) * tile,
        y: worldYFromMapPx((o.y + height) * tile + WINDOW_POOL_BELOW),
        order: order >= 0 ? order : null,
      };
    });
  }, [world, tile]);
  const lampGeometry = useMemo(
    () => createSpriteGeometry(atlas.frame(LIGHT_POOL_KEYS.lamp)),
    [atlas],
  );
  const windowGeometry = useMemo(
    () => createSpriteGeometry(atlas.frame(LIGHT_POOL_KEYS.window)),
    [atlas],
  );
  const lampMaterial = useMemo(() => createMistMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const windowMaterial = useMemo(() => createMistMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => lampGeometry.dispose(), [lampGeometry]);
  useEffect(() => () => windowGeometry.dispose(), [windowGeometry]);
  useEffect(() => () => lampMaterial.dispose(), [lampMaterial]);
  useEffect(() => () => windowMaterial.dispose(), [windowMaterial]);
  const lampMeshes = useRef<(Mesh | null)[]>([]);
  const windowMeshes = useRef<(Mesh | null)[]>([]);
  const houseCount = buildings.filter((b) => b.order !== null).length;

  useFrame(() => {
    const evening = lighting.uLightsOn.value;
    setMistOpacity(lampMaterial, LAMP_OPACITY * evening);
    setMistOpacity(windowMaterial, WINDOW_OPACITY * evening);
    thresholds.forEach((threshold, i) => {
      const mesh = lampMeshes.current[i];
      if (mesh) mesh.visible = evening > 0 && evening >= threshold;
    });
    const t = sceneTime();
    buildings.forEach((b, i) => {
      const mesh = windowMeshes.current[i];
      if (!mesh) return;
      const asleep =
        b.order !== null && isHouseAsleep(t, b.order, houseCount, ISLAND_CONFIG.villageNight);
      mesh.visible = evening > 0 && !asleep;
    });
  });

  return (
    <group>
      {lampSpots.map((spot, i) => (
        <mesh
          key={`lamp${String(i)}`}
          ref={(mesh) => {
            lampMeshes.current[i] = mesh;
          }}
          geometry={lampGeometry}
          material={lampMaterial}
          position={[spot.x, spot.y - LAMP_POOL_BELOW, POOL_Z]}
          visible={false}
        />
      ))}
      {buildings.map((b, i) => (
        <mesh
          key={`window${String(i)}`}
          ref={(mesh) => {
            windowMeshes.current[i] = mesh;
          }}
          geometry={windowGeometry}
          material={windowMaterial}
          position={[b.x, b.y, POOL_Z]}
          visible={false}
        />
      ))}
    </group>
  );
}
