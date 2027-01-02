import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { INN_ROOM_KEYS, SOUP_FRAMES, soupKey } from '../assets/paintInnRoom';
import { STEAM_KEYS } from '../assets/paintSmoke';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { innMusician } from '../core/game/innRoom';
import { INN_SEATS } from '../core/world/inn';
import type { World } from '../core/world/world';
import { useIslandUiStore } from '../state';
import { EveningMusic } from './EveningMusic';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createMistMaterial, createSpriteMaterial, setMistOpacity } from './spriteMaterial';
import { wispAt } from './steamWisps';
import { Occupant, ServedBowls, type Serving } from './TableLife';
import { VillagerBubbles } from './VillagerBubbles';
import { GROUND_DECAL_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const IN_FRONT = 0.003;
/** The glow lies on the floor, over the rug, under anything standing. */
const GLOW_Z = GROUND_DECAL_Z + 0.1;
/** The season's soup, in bowls. */
const SOUP: Serving = {
  seats: INN_SEATS,
  settings: ISLAND_CONFIG.inn,
  spriteKey: soupKey,
  frames: SOUP_FRAMES,
  inHands: { left: [-11, -8], right: [2, -8], down: [-4, -7], up: [-4, -9] },
};
/** Steam over the pot (from the hearth's left and its foot, map px). */
const POT_RISE_PX = 9;
const POT_AT = { x: 24, up: 33 } as const;
const POT_WISPS = 2;

interface InnLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The fire's glow on the floor (strongest in the dark), and the pot steaming over it. */
function Hearth({ world, atlas, lighting }: Omit<InnLifeProps, 'state'>): JSX.Element | null {
  const hearth = useMemo(() => world.objects.find((o) => o.kind === 'inn_hearth'), [world]);
  const geometries = useMemo(
    () => ({
      glow: createSpriteGeometry(atlas.frame(INN_ROOM_KEYS.glow)),
      steam: STEAM_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    }),
    [atlas],
  );
  const materials = useMemo(
    () => ({
      glow: createMistMaterial(atlas.texture, DAYLIGHT),
      steam: createSpriteMaterial(atlas.texture, lighting),
    }),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.glow.dispose();
      geometries.steam.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(
    () => () => {
      materials.glow.dispose();
      materials.steam.dispose();
    },
    [materials],
  );
  const wisps = useRef<(Mesh | null)[]>([]);
  const glowFrame = atlas.frame(INN_ROOM_KEYS.glow);
  const steamFrame = atlas.frame(STEAM_KEYS[0]);

  useFrame(({ clock }) => {
    if (!hearth) return;
    const now = clock.elapsedTime;
    const { glowByDay, glowAtNight, glowFlicker } = ISLAND_CONFIG.inn;
    const calm = useIslandUiStore.getState().reduceMotion;
    const flicker = calm ? 1 : 1 + glowFlicker * Math.sin(now * 8.3) * Math.sin(now * 2.9);
    const lit = glowByDay + (glowAtNight - glowByDay) * lighting.uLightsOn.value;
    setMistOpacity(materials.glow, lit * flicker);
    const foot = (hearth.y + 1) * TILE;
    wisps.current.forEach((mesh, i) => {
      if (!mesh) return;
      const wisp = wispAt(now, i / POT_WISPS, POT_RISE_PX);
      mesh.visible = wisp !== null;
      if (!wisp) return;
      mesh.geometry = geometries.steam[wisp.shape] ?? mesh.geometry;
      const top = foot - POT_AT.up - wisp.risePx;
      const x = hearth.x * TILE + POT_AT.x - 4 + i * 4;
      placeTopLeft(mesh, steamFrame, x, top, standingSpriteZ(foot) + IN_FRONT);
    });
  });

  if (!hearth) return null;
  return (
    <>
      <mesh
        geometry={geometries.glow}
        material={materials.glow}
        position={[
          (hearth.x + 1.5) * TILE,
          worldYFromMapPx((hearth.y + 1) * TILE) - glowFrame.height / 2,
          GLOW_Z,
        ]}
      />
      {Array.from({ length: POT_WISPS }, (_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            wisps.current[i] = mesh;
          }}
          geometry={geometries.steam[0]}
          material={materials.steam}
          visible={false}
        />
      ))}
    </>
  );
}

/**
 * The inn's moving parts: the guests, the innkeeper with the bowls, steam over the soup, the hearth's
 * glow, and the night owl's guitar.
 */
export function InnLife({ world, state, atlas, lighting }: InnLifeProps): JSX.Element | null {
  const { shift, doubles } = state.inn;
  const people = useMemo(() => (shift ? [shift.body, ...doubles] : []), [shift, doubles]);
  const props = { state, atlas, lighting };
  if (!shift) return null;
  return (
    <group>
      <Hearth world={world} atlas={atlas} lighting={lighting} />
      {people.map((body) => (
        <Occupant key={body.id} body={body} {...props} />
      ))}
      <ServedBowls service={state.inn} serving={SOUP} {...props} />
      <EveningMusic musician={innMusician} {...props} />
      <VillagerBubbles state={state} villagers={people} atlas={atlas} />
    </group>
  );
}
