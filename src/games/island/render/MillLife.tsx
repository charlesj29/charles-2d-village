import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import {
  CART_SACKS,
  FLOUR_SACK_KEY,
  MOTE_KEY,
  MOUSE_AT,
  MOUSE_KEY,
  ROPE_KEY,
} from '../assets/paintMillRoom';
import {
  GEAR_FRAMES,
  GEAR_KEYS,
  GEAR_REPEATS,
  SPOUT_AT,
  STONE_FRAMES,
  STONES_TURNING_KEY,
} from '../assets/paintMillWorks';
import { FLOUR_KEYS } from '../assets/paintSmoke';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import type { World } from '../core/world/world';
import { useIslandUiStore } from '../state';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { flourPuffAt, mouseUp, moteAt, ropeDip, sackDrop } from './millMotion';
import { pieceCorner } from './pieceCorner';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry, stillFrame } from './spriteGeometry';
import { createMistMaterial, createSpriteMaterial, setMistOpacity } from './spriteMaterial';

/** The big cog sits on a slower shaft than the sails outside (its turn against theirs), slower yet when calmed. */
const GEAR_SHARE = { usual: 0.5, calmed: 0.2 } as const;
const STONE_FRAME_SECONDS = 0.11;
/** Longest frame gap counted (s): after a hidden tab the gears don't leap round. */
const MOST_SECONDS = 0.1;
const MOTES = 14;
const MOTE_OPACITY = 0.75;
/** The mouse hides behind the grain: this far behind it (see `pieceCorner`'s depth), and how near you may come. */
const BEHIND = 0.006;
const MOUSE_SHY_PX = 34;
/** In the light, over everything in the room. */
const MOTE_Z = 40;

interface MillLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  readonly windStrength: () => number;
}

/** What moves inside the windmill: gears, stones, rope, flour, sacks on the cart, and a mouse. */
export function MillLife(props: MillLifeProps): JSX.Element {
  const { world, state, atlas, lighting, windStrength } = props;
  const corners = useMemo(
    () => ({
      gears: pieceCorner(world, atlas, 'mill_gears'),
      stones: pieceCorner(world, atlas, 'millstones'),
      rope: pieceCorner(world, atlas, 'mill_rope'),
      cart: pieceCorner(world, atlas, 'flour_cart'),
      grain: pieceCorner(world, atlas, 'grain_sacks'),
    }),
    [world, atlas],
  );
  const art = useMemo(() => {
    const turning = atlas.frame(STONES_TURNING_KEY);
    return {
      gears: GEAR_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
      stones: Array.from({ length: STONE_FRAMES }, (_, i) =>
        createSpriteGeometry(stillFrame(turning, i)),
      ),
      puffs: FLOUR_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
      rope: createSpriteGeometry(atlas.frame(ROPE_KEY)),
      sack: createSpriteGeometry(atlas.frame(FLOUR_SACK_KEY)),
      mouse: createSpriteGeometry(atlas.frame(MOUSE_KEY)),
      mote: createSpriteGeometry(atlas.frame(MOTE_KEY)),
    };
  }, [atlas]);
  useEffect(
    () => () =>
      Object.values(art)
        .flat()
        .forEach((geometry) => geometry.dispose()),
    [art],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const dust = useMemo(() => createMistMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => dust.dispose(), [dust]);
  const gears = useRef<Mesh>(null);
  const stones = useRef<Mesh>(null);
  const rope = useRef<Mesh>(null);
  const mouse = useRef<Mesh>(null);
  const puffs = useRef<(Mesh | null)[]>([]);
  const sacks = useRef<(Mesh | null)[]>([]);
  const motes = useRef<(Mesh | null)[]>([]);
  /** How far round the big cog is (turns), and how long the last sack and the mouse have been there. */
  const turned = useRef(0);
  const sackAge = useRef({ count: state.mill.sacks, seconds: Infinity });
  const peep = useRef(0);

  useFrame(({ clock }, gap) => {
    const seconds = clock.elapsedTime;
    const delta = Math.min(gap, MOST_SECONDS);
    const { reduceMotion } = useIslandUiStore.getState();
    const { mill, player } = state;
    const isGrinding = mill.grinding > 0;

    if (gears.current && corners.gears) {
      const share = reduceMotion ? GEAR_SHARE.calmed : GEAR_SHARE.usual;
      const speed = ISLAND_CONFIG.windmill.sailTurnsPerSecond * windStrength() * share;
      turned.current = (turned.current + delta * speed) % (1 / GEAR_REPEATS);
      const step = Math.floor(turned.current * GEAR_REPEATS * GEAR_FRAMES) % GEAR_FRAMES;
      gears.current.geometry = art.gears[step] ?? gears.current.geometry;
      const { left, top, z } = corners.gears;
      placeTopLeft(gears.current, atlas.frame(GEAR_KEYS[0] ?? ''), left, top, z);
    }
    if (stones.current && corners.stones) {
      stones.current.visible = isGrinding;
      const step = Math.floor(seconds / STONE_FRAME_SECONDS) % STONE_FRAMES;
      stones.current.geometry = art.stones[step] ?? stones.current.geometry;
      const { left, top, z } = corners.stones;
      placeTopLeft(stones.current, atlas.frame(STONES_TURNING_KEY), left, top, z);
    }
    if (rope.current && corners.rope) {
      const { grindSeconds } = ISLAND_CONFIG.windmill;
      const dip = isGrinding ? ropeDip(grindSeconds - mill.grinding) : 0;
      const { left, top, z } = corners.rope;
      placeTopLeft(rope.current, atlas.frame(ROPE_KEY), left, top + dip, z);
    }
    puffs.current.forEach((mesh, i) => {
      if (!mesh || !corners.stones) return;
      const puff = flourPuffAt(seconds, i);
      const key = FLOUR_KEYS[puff.size] ?? FLOUR_KEYS[0];
      mesh.visible = isGrinding && !reduceMotion && key !== undefined;
      if (!key) return;
      mesh.geometry = art.puffs[puff.size] ?? mesh.geometry;
      const { left, top, z } = corners.stones;
      placeTopLeft(mesh, atlas.frame(key), left + SPOUT_AT.x + puff.dx, top + SPOUT_AT.y + puff.dy, z); // prettier-ignore
    });

    const age = sackAge.current;
    age.seconds = mill.sacks > age.count ? 0 : age.seconds + delta;
    age.count = mill.sacks;
    sacks.current.forEach((mesh, i) => {
      if (!mesh || !corners.cart) return;
      mesh.visible = i < mill.sacks;
      const frame = atlas.frame(FLOUR_SACK_KEY);
      const fall = i === mill.sacks - 1 && !reduceMotion ? sackDrop(age.seconds) : 0;
      const { left, top, z } = corners.cart;
      placeTopLeft(
        mesh,
        frame,
        left + (CART_SACKS.lefts[i] ?? 0),
        top + CART_SACKS.foot - frame.height - fall,
        // (Behind the cart's near side.)
        z - BEHIND,
      );
    });

    if (mouse.current && corners.grain) {
      const { left, top, width, bottom, z } = corners.grain;
      const away = Math.hypot(player.x - left - width / 2, player.y - bottom);
      const comesUp = away > MOUSE_SHY_PX && mouseUp(seconds);
      // (It ducks quickly and comes up slowly.)
      const pace = comesUp ? 1.6 : -5;
      peep.current = Math.min(1, Math.max(0, peep.current + delta * pace));
      const frame = atlas.frame(MOUSE_KEY);
      const down = Math.round((1 - peep.current) * (MOUSE_AT.hides - MOUSE_AT.foot));
      mouse.current.visible = peep.current > 0;
      placeTopLeft(
        mouse.current,
        frame,
        left + MOUSE_AT.left,
        top + MOUSE_AT.foot - frame.height + down,
        z - BEHIND,
      );
    }
    const light = (1 - lighting.uLightsOn.value) * (1 - Math.min(1, state.weather.intensity));
    setMistOpacity(dust, MOTE_OPACITY * light);
    motes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const { x, y } = moteAt(reduceMotion ? 0 : seconds, i, isGrinding);
      placeTopLeft(mesh, atlas.frame(MOTE_KEY), x, y, MOTE_Z);
    });
  });

  return (
    <>
      <mesh ref={gears} geometry={art.gears[0]} material={material} />
      <mesh ref={stones} geometry={art.stones[0]} material={material} visible={false} />
      <mesh ref={rope} geometry={art.rope} material={material} />
      <mesh ref={mouse} geometry={art.mouse} material={material} visible={false} />
      {FLOUR_KEYS.map((key, i) => (
        <mesh
          key={key}
          ref={(mesh) => {
            puffs.current[i] = mesh;
          }}
          geometry={art.puffs[i]}
          material={material}
          visible={false}
        />
      ))}
      {CART_SACKS.lefts.map((left, i) => (
        <mesh
          key={left}
          ref={(mesh) => {
            sacks.current[i] = mesh;
          }}
          geometry={art.sack}
          material={material}
          visible={false}
        />
      ))}
      {Array.from({ length: MOTES }, (_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            motes.current[i] = mesh;
          }}
          geometry={art.mote}
          material={dust}
        />
      ))}
    </>
  );
}
