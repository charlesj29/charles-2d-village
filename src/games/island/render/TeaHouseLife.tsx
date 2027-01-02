import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { STEAM_KEYS } from '../assets/paintSmoke';
import { TEA_CUP_FRAMES, teaCupKey } from '../assets/paintTeaCorner';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { TEA_TABLES } from '../core/world/teaHouse';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { wispAt } from './steamWisps';
import { Occupant, ServedBowls, type Serving } from './TableLife';
import { VillagerBubbles } from './VillagerBubbles';
import { standingSpriteZ } from './worldSpace';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const IN_FRONT = 0.003;
/** The season's tea, in little cups. */
const TEA: Serving = {
  seats: TEA_TABLES.seats,
  settings: ISLAND_CONFIG.teaHouse,
  spriteKey: teaCupKey,
  frames: TEA_CUP_FRAMES,
  inHands: { left: [-10, -8], right: [3, -8], down: [-3, -7], up: [-3, -9] },
};
/** Steam from the kettle's spout (from the stove's left and its foot, map px). */
const SPOUT = { x: 19, up: 34 } as const;
const SPOUT_WISPS = 2;
const SPOUT_RISE_PX = 9;

interface TeaHouseLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Steam from the kettle, always just off the boil. */
function Kettle({ world, atlas, lighting }: Omit<TeaHouseLifeProps, 'state'>): JSX.Element | null {
  const stove = useMemo(() => world.objects.find((o) => o.kind === 'tea_stove'), [world]);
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
      const wisp = wispAt(clock.elapsedTime, i / SPOUT_WISPS, SPOUT_RISE_PX);
      mesh.visible = wisp !== null;
      if (!wisp) return;
      mesh.geometry = geometries[wisp.shape] ?? mesh.geometry;
      const top = foot - SPOUT.up - wisp.risePx;
      placeTopLeft(
        mesh,
        frame,
        stove.x * TILE + SPOUT.x + i * 2,
        top,
        standingSpriteZ(foot) + IN_FRONT,
      );
    });
  });

  if (!stove) return null;
  return (
    <>
      {Array.from({ length: SPOUT_WISPS }, (_, i) => (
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

/** The tea house's moving parts: Hana, whoever is in for a cup, the steaming cups and the kettle. */
export function TeaHouseLife({ world, state, atlas, lighting }: TeaHouseLifeProps): JSX.Element {
  const { shift, doubles } = state.teaRoom;
  const people = useMemo(() => [...(shift ? [shift.body] : []), ...doubles], [shift, doubles]);
  const props = { state, atlas, lighting };
  return (
    <group>
      <Kettle world={world} atlas={atlas} lighting={lighting} />
      {people.map((body) => (
        <Occupant key={body.id} body={body} {...props} />
      ))}
      <ServedBowls service={state.teaRoom} serving={TEA} {...props} />
      <VillagerBubbles state={state} villagers={people} atlas={atlas} />
    </group>
  );
}
