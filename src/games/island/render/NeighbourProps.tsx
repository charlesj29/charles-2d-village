import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { BufferGeometry, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BROOM_FRAME_COUNT, BROOM_SPRITE, CHORE_KEYS } from '../assets/paintChoreProps';
import { NEIGHBOUR_KEYS } from '../assets/paintNeighbourProps';
import { SEASON_TOOL_KEYS } from '../assets/paintSeasonTools';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import { isNeighbour, type Villager } from '../core/entities/villager';
import { seasonOf, type GameState } from '../core/game/gameState';
import { gardenTool, type DoorstepTool } from '../core/systems/doorstepChore';
import { seasonShown } from '../core/systems/seasons';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { standingSpriteZ } from './worldSpace';

/** The garden tools move as the keeper's broom does. */
const STROKE_SECONDS = 0.24;
const HANDS_ABOVE_FEET_PX = 7;
/** Three knocks with the hammer, then a look at it. */
const KNOCK_SECONDS = 0.2;
const KNOCKS: readonly number[] = [0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0];
/** The needles click, unhurried. */
const KNIT_SECONDS = 0.55;
const LAP_ABOVE_FEET_PX = 13;
/** Props sit a hair in front of (or behind) whoever holds them. */
const IN_FRONT = 0.002;

type Prop = DoorstepTool | 'hammer' | 'knitting' | 'posy' | 'teapot';
const KEYS: Readonly<Record<Prop, string>> = {
  broom: CHORE_KEYS.broom,
  can: SEASON_TOOL_KEYS.can,
  rake: SEASON_TOOL_KEYS.rake,
  shovel: SEASON_TOOL_KEYS.shovel,
  hammer: NEIGHBOUR_KEYS.hammer,
  knitting: NEIGHBOUR_KEYS.knitting,
  posy: NEIGHBOUR_KEYS.posy,
  teapot: CHORE_KEYS.teapot,
};
const PROPS = Object.keys(KEYS) as Prop[];

/** What they hold now (null: nothing), with its frame and where (top-left from their feet, map px). */
interface Held {
  readonly prop: Prop;
  readonly frame: number;
  readonly left: number;
  readonly up: number;
  /** Seen from behind: mostly hidden by them. */
  readonly behind?: boolean;
}

function held(villager: Villager, tool: DoorstepTool, seconds: number): Held | null {
  const { facing, activity, atErrand } = villager;
  if (villager.hidden) return null;
  const left = facing === 'left';
  const behind = facing === 'up';
  if (activity === 'tend' && atErrand) {
    const frame = Math.floor(seconds / STROKE_SECONDS) % BROOM_FRAME_COUNT;
    return { prop: tool, frame, left: left ? -BROOM_SPRITE.width : 0, up: HANDS_ABOVE_FEET_PX };
  }
  if (activity === 'mend' && atErrand) {
    const frame = KNOCKS[Math.floor(seconds / KNOCK_SECONDS) % KNOCKS.length] ?? 0;
    return { prop: 'hammer', frame, left: left ? -11 : 3, up: behind ? 12 : 10 };
  }
  if (activity === 'knit' && villager.sitting) {
    const frame = Math.floor(seconds / KNIT_SECONDS) % 2;
    return { prop: 'knitting', frame, left: -4, up: LAP_ABOVE_FEET_PX };
  }
  // (Carried about, like the tea tray: at the hip on the side they face.)
  const atHip = { frame: 0, left: left ? -9 : facing === 'down' ? -6 : 1, up: 8, behind };
  if (activity === 'posy') return { prop: 'posy', ...atHip };
  if (activity === 'serve' && villager.errand) return { prop: 'teapot', ...atHip };
  return null;
}

interface PropsOfNeighbour {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

function PropOf({
  state,
  atlas,
  lighting,
  villager,
}: PropsOfNeighbour & { readonly villager: Villager }): JSX.Element {
  const geometries = useMemo(
    () =>
      new Map<Prop, BufferGeometry>(
        PROPS.map((p) => [p, createSpriteGeometry(atlas.frame(KEYS[p]))]),
      ),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const thing = mesh.current;
    if (!thing) return;
    const tool = gardenTool(seasonShown(seasonOf(state, ISLAND_CONFIG)));
    const now = held(villager, tool, clock.elapsedTime);
    thing.visible = now !== null;
    if (!now) return;
    const geometry = geometries.get(now.prop);
    if (geometry && thing.geometry !== geometry) thing.geometry = geometry;
    setAnimationFrame(material, now.frame);
    // Where they are drawn (between logic steps), so it keeps to their hands.
    const at = state.interpolation;
    const smoothY = villager.previousY + (villager.y - villager.previousY) * at;
    const x = Math.round(villager.previousX + (villager.x - villager.previousX) * at);
    const y = Math.round(smoothY);
    const z = standingSpriteZ(Math.round(playerFootY(smoothY, ISLAND_CONFIG.player)));
    thing.scale.x = villager.facing === 'left' ? -1 : 1;
    const depth = now.behind ? z - IN_FRONT : z + IN_FRONT;
    placeTopLeft(thing, atlas.frame(KEYS[now.prop]), x + now.left, y - now.up, depth);
  });

  return (
    <mesh ref={mesh} geometry={geometries.get('hammer')} material={material} visible={false} />
  );
}

/** The gardener's tools, the carpenter's hammer, the knitting, the flowers and the teapot (island only). */
export function NeighbourProps(props: PropsOfNeighbour): JSX.Element {
  return (
    <group>
      {props.state.villagers
        .filter((villager) => isNeighbour(villager.role))
        .map((villager) => (
          <PropOf key={villager.id} villager={villager} {...props} />
        ))}
    </group>
  );
}
