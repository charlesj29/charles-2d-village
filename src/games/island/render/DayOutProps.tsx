import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { DAY_OUT_KEYS } from '../assets/paintDaysOut';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import type { GameState } from '../core/game/gameState';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ } from './worldSpace';

/** They sit a hair in front of (or behind) whoever holds them. */
const IN_FRONT = 0.002;
/** A few dabs with the brush, then a look at it. */
const DAB_SECONDS = 0.28;
const DABS: readonly number[] = [0, 1, 0, 1, 1, 0, 0, 0, 0];

const PROPS = ['brush', 'basket', 'pail', 'crook'] as const;
type Prop = (typeof PROPS)[number];

interface Held {
  readonly prop: Prop;
  /** Top-left from their feet (px), turned for the way they look. */
  readonly left: number;
  readonly up: number;
}

/** What they carry on a day out (null: nothing). */
function held(state: GameState, villager: Villager, seconds: number): Held | null {
  const { facing, activity, hidden, sitting, atErrand, id } = villager;
  if (hidden || sitting || villager.groceries || villager.carrying) return null;
  const left = facing === 'left';
  const atHip = { left: left ? -9 : facing === 'down' ? -9 : 2, up: 8 };
  if (activity === 'forage') return { prop: 'basket', ...atHip };
  // (A pail for the shells; in the swimming season they only bring themselves.)
  const combing =
    activity === 'beach' && !state.daysOut.parasols && !state.daysOut.swimmers.has(id);
  if (combing) return { prop: 'pail', ...atHip };
  if (activity === 'herd') return { prop: 'crook', left: left ? -10 : 5, up: 17 };
  if (activity !== 'paint' || !atErrand) return null;
  const dab = DABS[Math.floor(seconds / DAB_SECONDS) % DABS.length] ?? 0;
  return { prop: 'brush', left: left ? -11 : 4, up: 12 + dab };
}

interface DayOutPropsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The brush, the basket, the pail and the shepherd's crook, in whoever's hand. */
export function DayOutProps({ state, atlas, lighting }: DayOutPropsProps): JSX.Element {
  const meshes = useRef<(Mesh | null)[]>([]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const geometries = useMemo(
    () =>
      new Map(PROPS.map((p) => [p, createSpriteGeometry(atlas.frame(DAY_OUT_KEYS[p]))] as const)),
    [atlas],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useFrame(({ clock }) => {
    state.villagers.forEach((villager, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      const now = held(state, villager, clock.elapsedTime);
      mesh.visible = now !== null && !state.doorways.passing.has(villager);
      if (!now) return;
      mesh.geometry = geometries.get(now.prop) ?? mesh.geometry;
      const t = state.interpolation;
      const y = villager.previousY + (villager.y - villager.previousY) * t;
      const x = Math.round(villager.previousX + (villager.x - villager.previousX) * t);
      const z = standingSpriteZ(Math.round(playerFootY(y, ISLAND_CONFIG.player)));
      const depth = villager.facing === 'up' ? z - IN_FRONT : z + IN_FRONT;
      mesh.scale.x = villager.facing === 'left' ? -1 : 1;
      const frame = atlas.frame(DAY_OUT_KEYS[now.prop]);
      placeTopLeft(mesh, frame, x + now.left, Math.round(y) - now.up, depth);
    });
  });
  return (
    <>
      {state.villagers.map((villager, i) => (
        <mesh
          key={villager.id}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometries.get('basket')}
          material={material}
          visible={false}
        />
      ))}
    </>
  );
}
