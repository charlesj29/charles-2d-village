import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { STEAM_KEYS } from '../assets/paintSmoke';
import { ISLAND_CONFIG } from '../core/config';
import type { ObjectKind } from '../core/world/objects';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { wispAt } from './steamWisps';
import { standingSpriteZ } from './worldSpace';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const IN_FRONT = 0.003;
const WISPS = 2;

interface PotSteamProps {
  readonly world: World;
  /** What steams: where from its left and its foot (map px), and how high the steam goes. */
  readonly from: {
    readonly kind: ObjectKind;
    readonly x: number;
    readonly up: number;
    readonly risePx: number;
  };
  /** Only while this is so (left out: always). */
  readonly steaming?: () => boolean;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Steam from something on the stove, always just off the boil. */
export function PotSteam(props: PotSteamProps): JSX.Element | null {
  const { world, from, steaming, atlas, lighting } = props;
  const stove = useMemo(() => world.objects.find((o) => o.kind === from.kind), [world, from]);
  const geometries = useMemo(
    () => STEAM_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(
    () => () => {
      geometries.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => material.dispose(), [material]);
  const wisps = useRef<(Mesh | null)[]>([]);
  const frame = atlas.frame(STEAM_KEYS[0]);

  useFrame(({ clock }) => {
    if (!stove) return;
    const foot = (stove.y + 1) * TILE;
    wisps.current.forEach((mesh, i) => {
      if (!mesh) return;
      const wisp = wispAt(clock.elapsedTime, i / WISPS, from.risePx);
      mesh.visible = wisp !== null && (!steaming || steaming());
      if (!wisp) return;
      mesh.geometry = geometries[wisp.shape] ?? mesh.geometry;
      const top = foot - from.up - wisp.risePx;
      placeTopLeft(
        mesh,
        frame,
        stove.x * TILE + from.x + i * 2,
        top,
        standingSpriteZ(foot) + IN_FRONT,
      );
    });
  });

  if (!stove) return null;
  return (
    <>
      {Array.from({ length: WISPS }, (_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            wisps.current[i] = mesh;
          }}
          geometry={geometries[0]}
          material={material}
          visible={false}
        />
      ))}
    </>
  );
}
