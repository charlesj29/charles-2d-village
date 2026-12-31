import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { INN_ROOM_KEYS, SOUP_FRAMES, soupKey } from '../assets/paintInnRoom';
import { villagerSpriteKey } from '../assets/paintPlayer';
import { STEAM_KEYS } from '../assets/paintSmoke';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY, type Direction } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import { seasonOf, type GameState } from '../core/game/gameState';
import { bowlAtSeat, innMusician } from '../core/game/innRoom';
import { carriesSoup, type InnkeeperShift } from '../core/systems/innkeeper';
import { SEASONS, seasonShown } from '../core/systems/seasons';
import { INN_SEATS } from '../core/world/inn';
import type { World } from '../core/world/world';
import { useIslandUiStore } from '../state';
import { CharacterSprite } from './CharacterSprite';
import { EveningMusic } from './EveningMusic';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import {
  createMistMaterial,
  createSpriteMaterial,
  setAnimationFrame,
  setMistOpacity,
} from './spriteMaterial';
import { wispAt } from './steamWisps';
import { VillagerBubbles } from './VillagerBubbles';
import { GROUND_DECAL_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const IN_FRONT = 0.003;
/** The glow lies on the floor, over the rug, under anything standing. */
const GLOW_Z = GROUND_DECAL_Z + 0.1;
/** The bowl in the innkeeper's hands (its top-left, from the middle of the feet), by facing. */
const BOWL_BY_FACING = {
  left: [-11, -8],
  right: [2, -8],
  down: [-4, -7],
  up: [-4, -9],
} as const satisfies Record<Direction, readonly [number, number]>;
/** Steam over a full bowl, and over the pot (from the hearth's left and its foot, map px). */
const BOWL_RISE_PX = 7;
const POT_RISE_PX = 9;
const POT_AT = { x: 24, up: 33 } as const;
const POT_WISPS = 2;

interface InnLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}
type PartProps = Omit<InnLifeProps, 'world'>;

/** Someone in the room, in their indoor clothes (gone while they are out of it). */
function Occupant({ body, ...props }: PartProps & { readonly body: Villager }): JSX.Element {
  const keyFor = useCallback((facing: Direction) => villagerSpriteKey(body.look, facing), [body]);
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.visible = !body.hidden;
  });
  return (
    <group ref={group}>
      <CharacterSprite body={body} spriteKeyFor={keyFor} {...props} />
    </group>
  );
}

/** The season's soup: in the innkeeper's hands, and on the tables, steaming while it is full. */
function Soup({
  shift,
  state,
  atlas,
  lighting,
}: PartProps & { readonly shift: InnkeeperShift }): JSX.Element {
  const { geometries, steam } = useMemo(
    () => ({
      geometries: new Map(
        SEASONS.map((s) => [s, createSpriteGeometry(atlas.frame(soupKey(s)))] as const),
      ),
      steam: STEAM_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    }),
    [atlas],
  );
  // (A material each: how much is left differs from bowl to bowl.)
  const materials = useMemo(
    () => ({
      bowls: [...INN_SEATS, null].map(() => createSpriteMaterial(atlas.texture, lighting)),
      steam: createSpriteMaterial(atlas.texture, lighting),
    }),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.forEach((g) => g.dispose());
      steam.forEach((g) => g.dispose());
    },
    [geometries, steam],
  );
  useEffect(
    () => () => {
      materials.bowls.forEach((m) => m.dispose());
      materials.steam.dispose();
    },
    [materials],
  );
  const bowls = useRef<(Mesh | null)[]>([]);
  const wisps = useRef<(Mesh | null)[]>([]);
  const carried = useRef<Mesh>(null);
  const bowlFrame = atlas.frame(soupKey('winter'));
  const steamFrame = atlas.frame(STEAM_KEYS[0]);

  useFrame(({ clock }) => {
    const geometry = geometries.get(seasonShown(seasonOf(state, ISLAND_CONFIG)));
    if (!geometry) return;
    const puff = (mesh: Mesh | null | undefined, x: number, y: number, z: number, i: number) => {
      if (!mesh) return;
      const wisp = wispAt(clock.elapsedTime, (i * 0.37) % 1, BOWL_RISE_PX);
      mesh.visible = wisp !== null;
      if (!wisp) return;
      mesh.geometry = steam[wisp.shape] ?? mesh.geometry;
      placeTopLeft(mesh, steamFrame, x, y - steamFrame.height - wisp.risePx, z);
    };
    INN_SEATS.forEach(({ bowl, chair }, i) => {
      const mesh = bowls.current[i];
      const fill = bowlAtSeat(state, i, ISLAND_CONFIG.inn);
      const material = materials.bowls[i];
      const wisp = wisps.current[i];
      if (wisp) wisp.visible = false;
      if (!mesh || !material) return;
      mesh.visible = fill !== null;
      if (!fill) return;
      mesh.geometry = geometry;
      setAnimationFrame(material, SOUP_FRAMES[fill]);
      // (A stool stands before its counter, so the bowl is on the row behind it.)
      const row = chair.y * TILE > bowl.y ? chair.y : chair.y + 1;
      const z = standingSpriteZ(row * TILE) + IN_FRONT;
      placeTopLeft(mesh, bowlFrame, bowl.x, bowl.y - bowlFrame.height, z);
      if (fill === 'full') puff(wisp, bowl.x + 3, bowl.y - bowlFrame.height + 1, z, i);
    });
    const mesh = carried.current;
    if (!mesh) return;
    const { body } = shift;
    mesh.visible = carriesSoup(shift);
    const wisp = wisps.current[INN_SEATS.length];
    if (wisp) wisp.visible = false;
    if (!mesh.visible) return;
    mesh.geometry = geometry;
    const at = state.interpolation;
    const x = Math.round(body.previousX + (body.x - body.previousX) * at);
    const y = body.previousY + (body.y - body.previousY) * at;
    const [dx, dy] = BOWL_BY_FACING[body.facing];
    // (Seen from behind, the innkeeper is in front of it.)
    const depth = body.facing === 'up' ? -IN_FRONT : IN_FRONT;
    const z = standingSpriteZ(Math.round(playerFootY(y, ISLAND_CONFIG.player))) + depth;
    placeTopLeft(mesh, bowlFrame, x + dx, Math.round(y) + dy, z);
    puff(wisp, x + dx + 3, Math.round(y) + dy + 1, z, INN_SEATS.length);
  });

  const first = geometries.get('winter');
  return (
    <>
      {INN_SEATS.map((_, i) => (
        <mesh
          key={`bowl${String(i)}`}
          ref={(mesh) => {
            bowls.current[i] = mesh;
          }}
          geometry={first}
          material={materials.bowls[i]}
          visible={false}
        />
      ))}
      <mesh
        ref={carried}
        geometry={first}
        material={materials.bowls[INN_SEATS.length]}
        visible={false}
      />
      {[...INN_SEATS, null].map((_, i) => (
        <mesh
          key={`steam${String(i)}`}
          ref={(mesh) => {
            wisps.current[i] = mesh;
          }}
          geometry={steam[0]}
          material={materials.steam}
          visible={false}
        />
      ))}
    </>
  );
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
      <Soup shift={shift} {...props} />
      <EveningMusic musician={innMusician} {...props} />
      <VillagerBubbles state={state} villagers={people} atlas={atlas} />
    </group>
  );
}
