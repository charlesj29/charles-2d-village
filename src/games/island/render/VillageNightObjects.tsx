import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { MARKET_STALL_CLOSED_KEY } from '../assets/paintMarketStall';
import { roofSnowKey } from '../assets/paintRoofSnow';
import { ISLAND_CONFIG } from '../core/config';
import { bakeryOpen } from '../core/game/bakeryRoom';
import { innOpen } from '../core/systems/innEvening';
import type { SpriteInstance } from './objectSprites';
import { createSpriteGeometry } from './spriteGeometry';
import type { MistMaterial, SpriteMaterial } from './spriteMaterial';
import {
  BAKERY_LIGHTS_KEY,
  INN_LIGHTS_KEY,
  isHouseAsleep,
  isStallOpen,
  MARKET_STALL_KEY,
} from './villageNight';

type Batch = readonly [key: string, instances: readonly SpriteInstance[]];

interface HouseLightsProps {
  readonly atlas: SpriteAtlas;
  /** The house light batches (one sprite key each), with where each house's overlay goes. */
  readonly batches: readonly Batch[];
  /** The window-light material (untinted, hidden while the lamps are off). */
  readonly material: SpriteMaterial;
  /** The time of day the scene shows. */
  readonly sceneTime: () => number;
}

/**
 * The village houses' windows: lit in the evening like every window, then dark
 * one house after another late at night (left to right), until dawn; the bakery's are lit while its
 * door is open (the baker is up long before the sun), and so are the inn's. One mesh
 * per house, so each can go to bed on its own.
 */
export function HouseLights({
  atlas,
  batches,
  material,
  sceneTime,
}: HouseLightsProps): JSX.Element {
  const houses = useMemo(
    () =>
      batches
        .flatMap(([key, instances]) => instances.map((instance) => ({ key, instance })))
        // (The inn last: it takes no turn in going to bed.)
        .sort(
          (a, b) =>
            Number(a.key === INN_LIGHTS_KEY) - Number(b.key === INN_LIGHTS_KEY) ||
            a.instance.x - b.instance.x,
        ),
    [batches],
  );
  const geometries = useMemo(
    () => new Map(batches.map(([key]) => [key, createSpriteGeometry(atlas.frame(key))])),
    [atlas, batches],
  );
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  const meshes = useRef<(Mesh | null)[]>([]);
  const homes = houses.filter(({ key }) => key !== INN_LIGHTS_KEY).length;

  useFrame(() => {
    const t = sceneTime();
    houses.forEach(({ key }, order) => {
      const mesh = meshes.current[order];
      if (!mesh) return;
      mesh.visible =
        key === BAKERY_LIGHTS_KEY
          ? bakeryOpen(t, ISLAND_CONFIG.bakery)
          : key === INN_LIGHTS_KEY
            ? innOpen(t, ISLAND_CONFIG.inn)
            : !isHouseAsleep(t, order, homes, ISLAND_CONFIG.villageNight);
    });
  });

  return (
    <group>
      {houses.map(({ key, instance }, order) => (
        <mesh
          key={`${key}:${String(order)}`}
          ref={(mesh) => {
            meshes.current[order] = mesh;
          }}
          geometry={geometries.get(key)}
          material={material}
          position={[instance.x, instance.y, instance.z]}
        />
      ))}
    </group>
  );
}

interface MarketStallProps {
  readonly atlas: SpriteAtlas;
  readonly instances: readonly SpriteInstance[];
  readonly material: SpriteMaterial;
  readonly sceneTime: () => number;
  /** Snow on it in winter (faded in with winter: see `WorldObjects`). */
  readonly snowMaterial?: MistMaterial;
}

/** Its snow sits a hair in front of it. */
const STALL_SNOW_IN_FRONT = 0.0005;

/** The market stall: open by day; awning rolled up and crates covered at night. */
export function MarketStall({
  atlas,
  instances,
  material,
  sceneTime,
  snowMaterial,
}: MarketStallProps): JSX.Element {
  const open = useMemo(() => createSpriteGeometry(atlas.frame(MARKET_STALL_KEY)), [atlas]);
  const closed = useMemo(() => createSpriteGeometry(atlas.frame(MARKET_STALL_CLOSED_KEY)), [atlas]);
  const openSnow = useMemo(
    () => createSpriteGeometry(atlas.frame(roofSnowKey(MARKET_STALL_KEY))),
    [atlas],
  );
  const closedSnow = useMemo(
    () => createSpriteGeometry(atlas.frame(roofSnowKey(MARKET_STALL_CLOSED_KEY))),
    [atlas],
  );
  useEffect(() => () => open.dispose(), [open]);
  useEffect(() => () => closed.dispose(), [closed]);
  useEffect(() => () => openSnow.dispose(), [openSnow]);
  useEffect(() => () => closedSnow.dispose(), [closedSnow]);
  const meshes = useRef<(Mesh | null)[]>([]);
  const snowMeshes = useRef<(Mesh | null)[]>([]);

  useFrame(() => {
    const isOpen = isStallOpen(sceneTime(), ISLAND_CONFIG.villageNight);
    const geometry = isOpen ? open : closed;
    for (const mesh of meshes.current)
      if (mesh && mesh.geometry !== geometry) mesh.geometry = geometry;
    const snow = isOpen ? openSnow : closedSnow;
    for (const mesh of snowMeshes.current) if (mesh && mesh.geometry !== snow) mesh.geometry = snow;
  });

  return (
    <group>
      {instances.map((instance, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={open}
          material={material}
          position={[instance.x, instance.y, instance.z]}
        />
      ))}
      {snowMaterial &&
        instances.map((instance, i) => (
          <mesh
            key={`snow${String(i)}`}
            ref={(mesh) => {
              snowMeshes.current[i] = mesh;
            }}
            geometry={openSnow}
            material={snowMaterial}
            position={[instance.x, instance.y, instance.z + STALL_SNOW_IN_FRONT]}
          />
        ))}
    </group>
  );
}
