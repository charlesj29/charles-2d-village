// People at tables (the inn, the tea house): whoever is in the room, and what is served there.
import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { villagerSpriteKey } from '../assets/paintPlayer';
import { STEAM_KEYS } from '../assets/paintSmoke';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY, type Direction } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import { seasonOf, type GameState } from '../core/game/gameState';
import { fillAt, type Fill, type TableService } from '../core/game/tableService';
import { carriesSoup, type ServingSettings } from '../core/systems/innkeeper';
import { SEASONS, seasonShown, type Season } from '../core/systems/seasons';
import type { RoomSeat } from '../core/world/tableRoom';
import { CharacterSprite } from './CharacterSprite';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { wispAt } from './steamWisps';
import { standingSpriteZ } from './worldSpace';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const IN_FRONT = 0.003;
/** Steam over a full bowl. */
const BOWL_RISE_PX = 7;

interface PartProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Someone in the room, in their indoor clothes (gone while they are out of it). */
export function Occupant({ body, ...props }: PartProps & { readonly body: Villager }): JSX.Element {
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

/** What a room serves: a picture of it for each season, its frames, and how it lies in two hands. */
export interface Serving {
  readonly seats: readonly RoomSeat[];
  readonly settings: ServingSettings;
  readonly spriteKey: (season: Season) => string;
  readonly frames: Readonly<Record<Fill, number>>;
  /** Its top-left in the hands of whoever serves, from the middle of their feet, by facing. */
  readonly inHands: Readonly<Record<Direction, readonly [number, number]>>;
}

/** What is served: in the hands of whoever serves it, and on the tables, steaming while it is full. */
export function ServedBowls({
  service,
  serving,
  state,
  atlas,
  lighting,
}: PartProps & { readonly service: TableService; readonly serving: Serving }): JSX.Element {
  const { seats, settings, spriteKey, frames, inHands } = serving;
  const { geometries, steam } = useMemo(
    () => ({
      geometries: new Map(
        SEASONS.map((s) => [s, createSpriteGeometry(atlas.frame(spriteKey(s)))] as const),
      ),
      steam: STEAM_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    }),
    [atlas, spriteKey],
  );
  // (A material each: how much is left differs from bowl to bowl.)
  const materials = useMemo(
    () => ({
      bowls: [...seats, null].map(() => createSpriteMaterial(atlas.texture, lighting)),
      steam: createSpriteMaterial(atlas.texture, lighting),
    }),
    [atlas, lighting, seats],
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
  const bowlFrame = atlas.frame(spriteKey('winter'));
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
    const wispLeft = (left: number): number =>
      left + Math.floor((bowlFrame.width - steamFrame.width) / 2);
    seats.forEach(({ bowl, chair }, i) => {
      const mesh = bowls.current[i];
      const fill = fillAt(service, i, settings);
      const material = materials.bowls[i];
      const wisp = wisps.current[i];
      if (wisp) wisp.visible = false;
      if (!mesh || !material) return;
      mesh.visible = fill !== null;
      if (!fill) return;
      mesh.geometry = geometry;
      setAnimationFrame(material, frames[fill]);
      // (A stool stands before its counter, so the bowl is on the row behind it.)
      const row = chair.y * TILE > bowl.y ? chair.y : chair.y + 1;
      const z = standingSpriteZ(row * TILE) + IN_FRONT;
      placeTopLeft(mesh, bowlFrame, bowl.x, bowl.y - bowlFrame.height, z);
      if (fill === 'full') puff(wisp, wispLeft(bowl.x), bowl.y - bowlFrame.height + 1, z, i);
    });
    const mesh = carried.current;
    if (!mesh) return;
    const { shift } = service;
    mesh.visible = shift !== null && !shift.body.hidden && carriesSoup(shift);
    const wisp = wisps.current[seats.length];
    if (wisp) wisp.visible = false;
    if (!mesh.visible || !shift) return;
    const { body } = shift;
    mesh.geometry = geometry;
    const at = state.interpolation;
    const x = Math.round(body.previousX + (body.x - body.previousX) * at);
    const y = body.previousY + (body.y - body.previousY) * at;
    const [dx, dy] = inHands[body.facing];
    // (Seen from behind, they are in front of it.)
    const depth = body.facing === 'up' ? -IN_FRONT : IN_FRONT;
    const z = standingSpriteZ(Math.round(playerFootY(y, ISLAND_CONFIG.player))) + depth;
    placeTopLeft(mesh, bowlFrame, x + dx, Math.round(y) + dy, z);
    puff(wisp, wispLeft(x + dx), Math.round(y) + dy + 1, z, seats.length);
  });

  const first = geometries.get('winter');
  return (
    <>
      {seats.map((_, i) => (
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
        material={materials.bowls[seats.length]}
        visible={false}
      />
      {[...seats, null].map((_, i) => (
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
