import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import { hashCoords } from '@/shared/engine/random';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BLOSSOM_TREE_KEY } from '../assets/paintBlossomTree';
import { LEAF_KEYS, PETAL_KEYS } from '../assets/paintWeather';
import { ISLAND_CONFIG } from '../core/config';
import type { Drift } from '../core/systems/seasons';
import type { World } from '../core/world/world';
import { fallAt } from './petalFall';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Gold leaves: the second colour of the weather's leaves. */
const GOLD_LEAF = 1;
/** In front of its own tree (and of nothing that stands before it). */
const IN_FRONT = 0.01;

interface BlossomFallProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /** What the season sends drifting: petals in spring, leaves in autumn. */
  readonly drift: () => Drift;
}

/**
 * Along the blossom lane a petal or two is always on its way down from each tree (a gold leaf in
 * autumn; nothing in summer and winter). Purely drawn, from the clock alone.
 */
export function BlossomFall({ world, atlas, lighting, drift }: BlossomFallProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const falling = useMemo(
    () =>
      world.objects
        .filter((o) => o.kind === BLOSSOM_TREE_KEY)
        .flatMap((o) =>
          Array.from({ length: ISLAND_CONFIG.blossomFall.perTree }, (_, n) => ({
            x: (o.x + 0.5) * tile,
            footY: (o.y + 1) * tile,
            seed: hashCoords(o.x, o.y, n),
          })),
        ),
    [world, tile],
  );
  const petals = useMemo(
    () => PETAL_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    [atlas],
  );
  const leaves = useMemo(
    () => LEAF_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => petals.forEach((g) => g.dispose()), [petals]);
  useEffect(() => () => leaves.forEach((g) => g.dispose()), [leaves]);
  useEffect(() => () => material.dispose(), [material]);
  const groupRef = useRef<Group>(null);
  const meshes = useRef<(Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) return;
    const kind = drift();
    group.visible = kind === 'petals' || kind === 'autumnLeaves';
    if (!group.visible) return;
    falling.forEach((fall, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      const { dx, up, flip, colour } = fallAt(
        clock.elapsedTime,
        fall.seed,
        ISLAND_CONFIG.blossomFall.seconds,
      );
      const geometry = kind === 'petals' ? petals[colour * 2 + flip] : leaves[GOLD_LEAF * 2 + flip];
      if (geometry && mesh.geometry !== geometry) mesh.geometry = geometry;
      mesh.position.set(
        Math.round(fall.x + dx),
        worldYFromMapPx(Math.round(fall.footY - up)),
        standingSpriteZ(fall.footY) + IN_FRONT,
      );
    });
  });

  return (
    <group ref={groupRef} visible={false}>
      {falling.map((fall, i) => (
        <mesh
          key={fall.seed}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={petals[0]}
          material={material}
        />
      ))}
    </group>
  );
}
