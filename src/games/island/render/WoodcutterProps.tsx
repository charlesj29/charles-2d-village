import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { AtlasFrame } from '@/shared/render/atlasLayout';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { WOODCUTTER_KEYS } from '../assets/paintWoodcutter';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import type { GameState } from '../core/game/gameState';
import { campfireEvening } from '../core/systems/campfire';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** One swing of the axe: raised for most of it, then down for a moment (seconds). */
const SWING_SECONDS = 1.1;
const DOWN_SHARE = 0.3;
/** The hands, from the feet (map pixels): the side view's hand is level with the body's middle. */
const HAND_UP = 7;
/** A hair in front of (or behind) whoever holds a thing. */
const IN_FRONT = 0.002;
/** The fallen log lies on the ground in front of him at the forest's edge (from his feet). */
const LOG_AHEAD = { x: 6, y: -11 } as const;

/** Puts a mesh with its sprite's top-left at a map pixel. */
function placeTopLeft(mesh: Mesh, frame: AtlasFrame, left: number, top: number, z: number): void {
  mesh.position.set(left + frame.width / 2, worldYFromMapPx(top) - frame.height / 2, z);
}

interface WoodcutterPropsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * The lumberjack's axe (stuck in the chopping block until he takes it; over his shoulder on the way;
 * swinging at the block or at a fallen log), the log on the block with chips flying, and the bundle
 * of firewood he carries (to the bakery, to the woodshed, and to the campfire on its evenings).
 */
export function WoodcutterProps({ state, atlas, lighting }: WoodcutterPropsProps): JSX.Element {
  const man = useMemo(() => state.villagers.find((v) => v.role === 'lumberjack'), [state]);
  const block = useMemo(
    () => state.world.objects.find((o) => o.kind === 'chopping_block'),
    [state],
  );
  const frames = useMemo(
    () => ({
      stuck: atlas.frame(WOODCUTTER_KEYS.axeStuck),
      raised: atlas.frame(WOODCUTTER_KEYS.axeRaised),
      down: atlas.frame(WOODCUTTER_KEYS.axeDown),
      bundle: atlas.frame(WOODCUTTER_KEYS.bundle),
      billet: atlas.frame(WOODCUTTER_KEYS.billet),
      chips: atlas.frame(WOODCUTTER_KEYS.chips),
      log: atlas.frame('log_bench'),
    }),
    [atlas],
  );
  const geometries = useMemo(
    () => ({
      stuck: createSpriteGeometry(frames.stuck),
      raised: createSpriteGeometry(frames.raised),
      down: createSpriteGeometry(frames.down),
      bundle: createSpriteGeometry(frames.bundle),
      billet: createSpriteGeometry(frames.billet),
      chips: createSpriteGeometry(frames.chips),
      log: createSpriteGeometry(frames.log),
    }),
    [frames],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => material.dispose(), [material]);
  const stuck = useRef<Mesh>(null);
  const axe = useRef<Mesh>(null);
  const billet = useRef<Mesh>(null);
  const chips = useRef<Mesh>(null);
  const log = useRef<Mesh>(null);
  const bundle = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const meshes = [stuck, axe, billet, chips, log, bundle].map((r) => r.current);
    if (!man || meshes.some((m) => !m)) return;
    for (const mesh of meshes) if (mesh) mesh.visible = false;
    const tile = ISLAND_CONFIG.map.tileSizePx;
    const out = !man.hidden;
    const withAxe = out && (man.activity === 'chop' || man.activity === 'forest');
    if (block && stuck.current && !withAxe) {
      // The blade buried in the block's top.
      stuck.current.visible = true;
      const footY = (block.y + 1) * tile;
      placeTopLeft(
        stuck.current,
        frames.stuck,
        block.x * tile + 5,
        block.y * tile - 1,
        standingSpriteZ(footY) + IN_FRONT,
      );
    }
    const x = Math.round(man.x);
    const y = Math.round(man.y);
    // At the depth of his feet, like him (just in front, or behind).
    const z = standingSpriteZ(Math.round(playerFootY(man.y, ISLAND_CONFIG.player)));
    const left = man.facing === 'left';
    const working = withAxe && man.atErrand && !man.talking && !man.chat;
    if (withAxe && axe.current) {
      const down = working && (clock.elapsedTime / SWING_SECONDS) % 1 > 1 - DOWN_SHARE;
      const frame = down ? frames.down : frames.raised;
      const geometry = down ? geometries.down : geometries.raised;
      if (axe.current.geometry !== geometry) axe.current.geometry = geometry;
      axe.current.visible = true;
      axe.current.scale.x = left ? -1 : 1;
      const top = y - HAND_UP - (down ? 1 : frame.height - 1);
      placeTopLeft(axe.current, frame, left ? x - 2 - frame.width : x + 2, top, z + IN_FRONT);
      if (down && man.activity === 'chop' && chips.current) {
        chips.current.visible = true;
        placeTopLeft(chips.current, frames.chips, left ? x - 20 : x + 13, y - 12, z + IN_FRONT);
      }
    }
    if (working && man.activity === 'chop' && block && billet.current) {
      billet.current.visible = true;
      const footY = (block.y + 1) * tile;
      placeTopLeft(
        billet.current,
        frames.billet,
        block.x * tile + 5,
        block.y * tile + 2,
        standingSpriteZ(footY) + IN_FRONT,
      );
    }
    if (working && man.activity === 'forest' && log.current) {
      log.current.visible = true;
      const logLeft = left ? x - LOG_AHEAD.x - frames.log.width : x + LOG_AHEAD.x;
      placeTopLeft(log.current, frames.log, logLeft, y + LOG_AHEAD.y, standingSpriteZ(y - 1));
    }
    // The firewood: on the way to the bakery or the woodshed; at the woodshed, stacking it; and
    // to the campfire on its evenings.
    const fireEvening =
      man.activity === 'gather' &&
      campfireEvening(state.day, ISLAND_CONFIG.campfire) &&
      !state.rainSense.raining &&
      state.routinePlaces.campfireSeats.length > 0;
    const carrying =
      out &&
      ((man.activity === 'firewood' && !man.atErrand) ||
        man.activity === 'stack' ||
        (fireEvening && !man.atErrand));
    if (carrying && bundle.current) {
      bundle.current.visible = true;
      const side = man.facing === 'left' ? -10 : man.facing === 'down' ? -6 : 0;
      const depth = man.facing === 'up' ? z - IN_FRONT : z + IN_FRONT;
      placeTopLeft(bundle.current, frames.bundle, x + side, y - 10, depth);
    }
  });

  return (
    <group>
      <mesh ref={stuck} geometry={geometries.stuck} material={material} visible={false} />
      <mesh ref={axe} geometry={geometries.raised} material={material} visible={false} />
      <mesh ref={billet} geometry={geometries.billet} material={material} visible={false} />
      <mesh ref={chips} geometry={geometries.chips} material={material} visible={false} />
      <mesh ref={log} geometry={geometries.log} material={material} visible={false} />
      <mesh ref={bundle} geometry={geometries.bundle} material={material} visible={false} />
    </group>
  );
}
