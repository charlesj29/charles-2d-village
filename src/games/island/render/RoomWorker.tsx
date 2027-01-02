import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { villagerSpriteKey } from '../assets/paintPlayer';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY, type Direction } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import type { GameState } from '../core/game/gameState';
import { CharacterSprite } from './CharacterSprite';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { VillagerBubbles } from './VillagerBubbles';
import { standingSpriteZ } from './worldSpace';

/** Where the middle of the hands is, and the foot of what is in them (from the middle of the feet). */
const HANDS = {
  left: { x: -6, foot: 1 },
  right: { x: 6, foot: 1 },
  down: { x: 0, foot: 2 },
  up: { x: 0, foot: 0 },
} as const satisfies Record<Direction, { x: number; foot: number }>;
const IN_FRONT = 0.003;

interface RoomWorkerProps {
  readonly body: Villager;
  /** Sprite keys of everything they ever carry, and which of them it is now (null: nothing). */
  readonly loads: readonly string[];
  readonly carries: () => string | null;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Somebody at work in a room (the baker, Pip): gone while they are out, something in their hands on the way. */
export function RoomWorker({
  body,
  loads,
  carries,
  state,
  atlas,
  lighting,
}: RoomWorkerProps): JSX.Element {
  const keyFor = useCallback((facing: Direction) => villagerSpriteKey(body.look, facing), [body]);
  const carried = useMemo(
    () =>
      new Map(
        loads.map((key) => {
          const frame = atlas.frame(key);
          return [key, { frame, geometry: createSpriteGeometry(frame) }] as const;
        }),
      ),
    [atlas, loads],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(
    () => () => {
      carried.forEach(({ geometry }) => {
        geometry.dispose();
      });
    },
    [carried],
  );
  useEffect(() => () => material.dispose(), [material]);
  const group = useRef<Group>(null);
  const load = useRef<Mesh>(null);
  const people = useMemo(() => [body], [body]);

  useFrame(() => {
    if (group.current) group.current.visible = !body.hidden;
    if (!load.current) return;
    const now = carried.get(carries() ?? '');
    load.current.visible = now !== undefined;
    if (!now) return;
    const { frame, geometry } = now;
    load.current.geometry = geometry;
    const at = state.interpolation;
    const x = Math.round(body.previousX + (body.x - body.previousX) * at);
    const y = body.previousY + (body.y - body.previousY) * at;
    const hands = HANDS[body.facing];
    // (Seen from behind, they are in front of it.)
    const depth = body.facing === 'up' ? -IN_FRONT : IN_FRONT;
    const z = standingSpriteZ(Math.round(playerFootY(y, ISLAND_CONFIG.player))) + depth;
    const left = x + hands.x - Math.floor(frame.width / 2);
    placeTopLeft(load.current, frame, left, Math.round(y) + hands.foot - frame.height, z);
  });

  return (
    <>
      <group ref={group}>
        <CharacterSprite
          body={body}
          spriteKeyFor={keyFor}
          state={state}
          atlas={atlas}
          lighting={lighting}
        />
        <mesh
          ref={load}
          geometry={carried.values().next().value?.geometry}
          material={material}
          visible={false}
        />
      </group>
      <VillagerBubbles state={state} villagers={people} atlas={atlas} />
    </>
  );
}
