import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { catchKey } from '../assets/paintFish';
import { caseSpot, KEEPSAKE_KEYS, photoSpot, PLAQUE_FISH } from '../assets/paintKeepsakes';
import { shoreFindKey } from '../assets/paintShoreFinds';
import { ISLAND_CONFIG } from '../core/config';
import { FISH_IDS } from '../core/content/fish';
import { BOWL_APPLES } from '../core/content/keepsakes';
import { MOMENT_IDS } from '../core/content/moments';
import { SHORE_FIND_IDS } from '../core/content/shore';
import type { GameState } from '../core/game/gameState';
import { bestCatch } from '../core/systems/fishing';
import { OBJECT_REGISTRY, type ObjectKind } from '../core/world/objects';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ } from './worldSpace';

/** Each sits just on its piece. */
const ON_IT = 0.001;
/** The bowl, in the middle of its little table (from the table picture's top left). */
const BOWL_ON_TABLE = { x: 2, y: -4 } as const;

interface KeepsakesProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

interface Item {
  readonly key: string;
  readonly on: ObjectKind;
  readonly x: number;
  readonly y: number;
  readonly shown: (state: GameState) => boolean;
}

/** Everything that could be on show, and when it is. */
const ITEMS: readonly Item[] = [
  ...FISH_IDS.map((id) => ({
    key: catchKey(id),
    on: 'fish_plaque' as const,
    ...PLAQUE_FISH,
    shown: (state: GameState) => bestCatch(state.fishing.caught) === id,
  })),
  ...MOMENT_IDS.map((id, i) => ({
    key: KEEPSAKE_KEYS.photo(id),
    on: 'photo_board' as const,
    ...photoSpot(i),
    shown: (state: GameState) => state.moments.seen.has(id),
  })),
  ...SHORE_FIND_IDS.map((id, i) => ({
    key: shoreFindKey(id),
    on: 'shell_case' as const,
    ...caseSpot(i),
    shown: (state: GameState) => state.shore.found.has(id),
  })),
  ...Array.from({ length: BOWL_APPLES + 1 }, (_, apples) => ({
    key: KEEPSAKE_KEYS.bowl(apples),
    on: 'side_table' as const,
    ...BOWL_ON_TABLE,
    shown: (state: GameState) => Math.min(BOWL_APPLES, state.orchard.picked) === apples,
  })),
];

/** What you've found on the island, on show in your cottage: fish, pictures, shells and apples. */
export function Keepsakes({ world, state, atlas, lighting }: KeepsakesProps): JSX.Element {
  const geometries = useMemo(
    () => ITEMS.map(({ key }) => createSpriteGeometry(atlas.frame(key))),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => material.dispose(), [material]);
  const meshes = useRef<(Mesh | null)[]>([]);

  useEffect(() => {
    const tile = ISLAND_CONFIG.map.tileSizePx;
    ITEMS.forEach(({ key, on, x, y }, i) => {
      const mesh = meshes.current[i];
      const piece = world.objects.find((o) => o.kind === on);
      if (!mesh || !piece) return;
      const { footprint, spriteKey } = OBJECT_REGISTRY[on];
      const footY = (piece.y + footprint.height) * tile;
      const top = footY - atlas.frame(spriteKey).height;
      placeTopLeft(
        mesh,
        atlas.frame(key),
        piece.x * tile + x,
        top + y,
        standingSpriteZ(footY) + ON_IT,
      );
    });
  }, [world, atlas]);

  useFrame(() => {
    meshes.current.forEach((mesh, i) => {
      if (mesh) mesh.visible = ITEMS[i]?.shown(state) ?? false;
    });
  });

  return (
    <group>
      {ITEMS.map(({ key }, i) => (
        <mesh
          key={key}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometries[i]}
          material={material}
          visible={false}
        />
      ))}
    </group>
  );
}
