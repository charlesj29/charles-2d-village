import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { BufferGeometry, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BROOM_FRAME_COUNT, BROOM_SPRITE, CHORE_KEYS } from '../assets/paintChoreProps';
import { SEASON_TOOL_KEYS } from '../assets/paintSeasonTools';
import { doorstepHeap, type DoorstepHeap, type DoorstepTool } from '../core/systems/doorstepChore';
import { seasonShown } from '../core/systems/seasons';
import { playerFootY } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import { ISLAND_CONFIG } from '../core/config';
import { doorstepToolNow, seasonOf, type GameState } from '../core/game/gameState';
import type { LightingUniforms } from './lighting';
import { BOB_HZ, placeTopLeft, ROD_BY_FACING } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, showAnimationFrameAt } from './spriteMaterial';
import { GROUND_DECAL_Z, standingSpriteZ } from './worldSpace';

/** One frame of the sweeping stroke. */
const SWEEP_SECONDS = 0.22;
/**
 * Where the broom's top meets the hands: the villagers' side-view hand sits 7 px
 * above the feet, level with the body's middle (from the feet, map pixels).
 */
const HANDS = { forward: 0, up: 7 } as const;
/** The keeper's heap of leaves or snow: beside her door (its top-left, from the door tile's). */
const HEAP_FROM_DOOR_PX = { x: 13, y: 10 } as const;
/** The tools of the doorstep chore, by what she holds (all the broom's size). */
const TOOL_KEYS: Readonly<Record<DoorstepTool, string>> = {
  broom: CHORE_KEYS.broom,
  can: SEASON_TOOL_KEYS.can,
  rake: SEASON_TOOL_KEYS.rake,
  shovel: SEASON_TOOL_KEYS.shovel,
};
const HEAP_KEYS: Readonly<Record<DoorstepHeap, string>> = {
  leaves: SEASON_TOOL_KEYS.leafHeap,
  snow: SEASON_TOOL_KEYS.snowHeap,
};

/** Brushing the llama: strokes a second, and how far up and down. */
const BRUSH_HZ = 0.8;
const BRUSH_STROKE_PX = 2;
/** Eating: a bite every so often, the sandwich lifted this far. */
const BITE_SECONDS = 3;
const BITE_SHARE = 0.25;
const BITE_LIFT_PX = 3;
const SANDWICH_ABOVE_FEET_PX = 14;
const SANDWICH_STANDING_PX = 10;
/** Props sit a hair in front of (or behind) the villager holding them. */
const IN_FRONT = 0.002;
/** The washing basket is held at the hip, this far above the feet. */
const BASKET_ABOVE_FEET_PX = 9;
/** Where a sitting reader's lap is: the sitting sprite is lifted onto the seat. */
const LAP_ABOVE_FEET_PX = 12;

/** Where the tackle box goes (its top-left, from the feet), behind whichever way the angler faces. */
const TACKLE_BY_FACING = {
  up: [-4, 2],
  down: [-4, -14],
  left: [5, -3],
  right: [-14, -3],
} as const satisfies Record<string, readonly [number, number]>;

interface ChorePropsOfProps {
  readonly state: GameState;
  readonly villager: Villager;
  readonly pasture: GameState['pasture'];
  readonly post: GameState['post'];
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

function ChorePropsOf({
  state,
  villager,
  pasture,
  post,
  atlas,
  lighting,
}: ChorePropsOfProps): JSX.Element {
  const frames = useMemo(
    () => ({
      bucket: atlas.frame(CHORE_KEYS.bucket),
      bobber: atlas.frame(CHORE_KEYS.bobber),
      book: atlas.frame(CHORE_KEYS.book),
      basket: atlas.frame(CHORE_KEYS.basket),
      scoop: atlas.frame(CHORE_KEYS.scoop),
      eggs: atlas.frame(CHORE_KEYS.eggs),
      hay: atlas.frame(CHORE_KEYS.hay),
      stool: atlas.frame(CHORE_KEYS.stool),
      pail: atlas.frame(CHORE_KEYS.pail),
      brush: atlas.frame(CHORE_KEYS.brush),
      letter: atlas.frame(CHORE_KEYS.letter),
      letters: atlas.frame(CHORE_KEYS.letters),
      sandwich: atlas.frame(CHORE_KEYS.sandwich),
      tackle: atlas.frame(CHORE_KEYS.tackle),
      bread: atlas.frame(CHORE_KEYS.bread),
    }),
    [atlas],
  );
  const geometries = useMemo(
    () => ({
      bucket: createSpriteGeometry(frames.bucket),
      // One per way of holding it: the rods differ in size, so each needs its own plane.
      rodSide: createSpriteGeometry(atlas.frame(CHORE_KEYS.rodSide)),
      rodDown: createSpriteGeometry(atlas.frame(CHORE_KEYS.rodDown)),
      rodUp: createSpriteGeometry(atlas.frame(CHORE_KEYS.rodUp)),
      bobber: createSpriteGeometry(frames.bobber),
      book: createSpriteGeometry(frames.book),
      basket: createSpriteGeometry(frames.basket),
      scoop: createSpriteGeometry(frames.scoop),
      eggs: createSpriteGeometry(frames.eggs),
      hay: createSpriteGeometry(frames.hay),
      stool: createSpriteGeometry(frames.stool),
      pail: createSpriteGeometry(frames.pail),
      brush: createSpriteGeometry(frames.brush),
      letter: createSpriteGeometry(frames.letter),
      letters: createSpriteGeometry(frames.letters),
      sandwich: createSpriteGeometry(frames.sandwich),
      tackle: createSpriteGeometry(frames.tackle),
      bread: createSpriteGeometry(frames.bread),
    }),
    [atlas, frames],
  );
  const tools = useMemo(
    (): Record<DoorstepTool, BufferGeometry> => ({
      broom: createSpriteGeometry(atlas.frame(TOOL_KEYS.broom)),
      can: createSpriteGeometry(atlas.frame(TOOL_KEYS.can)),
      rake: createSpriteGeometry(atlas.frame(TOOL_KEYS.rake)),
      shovel: createSpriteGeometry(atlas.frame(TOOL_KEYS.shovel)),
    }),
    [atlas],
  );
  const heaps = useMemo(
    (): Record<DoorstepHeap, BufferGeometry> => ({
      leaves: createSpriteGeometry(atlas.frame(HEAP_KEYS.leaves)),
      snow: createSpriteGeometry(atlas.frame(HEAP_KEYS.snow)),
    }),
    [atlas],
  );
  // The broom sweeps on its own clock; everything else is still.
  const broomMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => Object.values(tools).forEach((g) => g.dispose()), [tools]);
  useEffect(() => () => Object.values(heaps).forEach((g) => g.dispose()), [heaps]);
  useEffect(() => () => broomMaterial.dispose(), [broomMaterial]);
  useEffect(() => () => material.dispose(), [material]);
  const broom = useRef<Mesh>(null);
  const heap = useRef<Mesh>(null);
  /** The day she last raked or shovelled at her door: the heap stays there till the day is out. */
  const heapedOn = useRef<number | null>(null);
  const bucket = useRef<Mesh>(null);
  const rod = useRef<Mesh>(null);
  const bobber = useRef<Mesh>(null);
  const book = useRef<Mesh>(null);
  const basket = useRef<Mesh>(null);
  const scoop = useRef<Mesh>(null);
  const eggs = useRef<Mesh>(null);
  const hay = useRef<Mesh>(null);
  const stool = useRef<Mesh>(null);
  const pail = useRef<Mesh>(null);
  const brush = useRef<Mesh>(null);
  const letter = useRef<Mesh>(null);
  const letters = useRef<Mesh>(null);
  const sandwich = useRef<Mesh>(null);
  const tackle = useRef<Mesh>(null);
  const bread = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const working = villager.atErrand && !villager.hidden;
    const doing = working ? villager.activity : null;
    // Where the villager is drawn (between logic steps), so what they carry keeps to their hands.
    const at = state.interpolation;
    const smoothX = villager.previousX + (villager.x - villager.previousX) * at;
    const smoothY = villager.previousY + (villager.y - villager.previousY) * at;
    const x = Math.round(smoothX);
    const y = Math.round(smoothY);
    // At the depth of their feet, like the villager themselves (just in front, or behind).
    const z = standingSpriteZ(Math.round(playerFootY(smoothY, ISLAND_CONFIG.player)));
    const t = clock.elapsedTime;

    if (broom.current) {
      broom.current.visible = doing === 'sweep';
      if (doing === 'sweep') {
        // The season's tool: broom, watering can, rake or snow shovel (one size, one stroke).
        const tool = doorstepToolNow(state, ISLAND_CONFIG);
        if (broom.current.geometry !== tools[tool]) broom.current.geometry = tools[tool];
        showAnimationFrameAt(broomMaterial, t, SWEEP_SECONDS, BROOM_FRAME_COUNT);
        // Side on, working the ground in front; mirrored when facing left.
        const left = villager.facing === 'left';
        broom.current.scale.x = left ? -1 : 1;
        const broomLeft = left ? x - HANDS.forward - BROOM_SPRITE.width : x + HANDS.forward;
        placeTopLeft(
          broom.current,
          atlas.frame(TOOL_KEYS[tool]),
          broomLeft,
          y - HANDS.up,
          z + IN_FRONT,
        );
        if (tool === 'rake' || tool === 'shovel') heapedOn.current = state.day;
      }
    }
    if (heap.current) {
      const kind = doorstepHeap(seasonShown(seasonOf(state, ISLAND_CONFIG)));
      const shown = kind !== null && heapedOn.current === state.day;
      heap.current.visible = shown;
      if (shown) {
        if (heap.current.geometry !== heaps[kind]) heap.current.geometry = heaps[kind];
        const tile = ISLAND_CONFIG.map.tileSizePx;
        placeTopLeft(
          heap.current,
          atlas.frame(HEAP_KEYS[kind]),
          villager.door.x * tile + HEAP_FROM_DOOR_PX.x,
          villager.door.y * tile + HEAP_FROM_DOOR_PX.y,
          GROUND_DECAL_Z,
        );
      }
    }
    if (bucket.current) {
      // The keeper's water, and Old Tom refilling the hens' dish.
      const carryingWater = doing === 'water' || doing === 'refill';
      bucket.current.visible = carryingWater;
      if (carryingWater) placeTopLeft(bucket.current, frames.bucket, x + 5, y - 7, z + IN_FRONT);
    }
    const fishing = doing === 'fish';
    if (rod.current && bobber.current) {
      rod.current.visible = fishing;
      bobber.current.visible = fishing;
      if (fishing) {
        const pose = ROD_BY_FACING[villager.facing];
        const rodGeometry =
          pose.key === CHORE_KEYS.rodSide
            ? geometries.rodSide
            : pose.key === CHORE_KEYS.rodUp
              ? geometries.rodUp
              : geometries.rodDown;
        if (rod.current.geometry !== rodGeometry) rod.current.geometry = rodGeometry;
        const rodFrame = atlas.frame(pose.key);
        rod.current.scale.x = pose.mirror ? -1 : 1;
        // At the angler's own depth (their feet), so the rod sits in their hands, not behind them.
        const depth = pose.behind ? z - IN_FRONT : z + IN_FRONT;
        placeTopLeft(rod.current, rodFrame, x + pose.rod[0], y + pose.rod[1], depth);
        const bob = Math.sin(t * Math.PI * 2 * BOB_HZ) > 0.55 ? 1 : 0;
        placeTopLeft(
          bobber.current,
          frames.bobber,
          x + pose.bobber[0],
          y + pose.bobber[1] + bob,
          standingSpriteZ(y + pose.bobber[1]),
        );
      }
    }
    if (tackle.current) {
      // The tackle box behind the angler, on the same plank.
      tackle.current.visible = fishing;
      if (fishing) {
        const [dx, dy] = TACKLE_BY_FACING[villager.facing];
        placeTopLeft(tackle.current, frames.tackle, x + dx, y + dy, standingSpriteZ(y + dy + 7));
      }
    }
    if (bread.current) {
      // A basket of bread from the market, at the hip on the side they face.
      const shopping = !villager.hidden && villager.groceries;
      bread.current.visible = shopping;
      if (shopping) {
        const side = villager.facing === 'left' ? -8 : villager.facing === 'down' ? -6 : 2;
        const depth = villager.facing === 'up' ? z - IN_FRONT : z + IN_FRONT;
        placeTopLeft(bread.current, frames.bread, x + side, y - 8, depth);
      }
    }
    if (basket.current) {
      // The washing basket: on the way to a line, at it, and carried home after taking it in.
      const carrying = !villager.hidden && (villager.activity === 'laundry' || villager.carrying);
      basket.current.visible = carrying;
      if (carrying) {
        // Held at the hip on the side she faces; seen from behind it peeks out at her right hip.
        const side = villager.facing === 'left' ? -9 : villager.facing === 'down' ? -5 : 1;
        const depth = villager.facing === 'up' ? z - IN_FRONT : z + IN_FRONT;
        placeTopLeft(basket.current, frames.basket, x + side, y - BASKET_ABOVE_FEET_PX, depth);
      }
    }
    if (scoop.current) {
      // Old Tom scattering grain over the trough.
      scoop.current.visible = doing === 'feed';
      if (doing === 'feed') placeTopLeft(scoop.current, frames.scoop, x - 9, y - 9, z + IN_FRONT);
    }
    if (eggs.current) {
      // The eggs: gathered at the nesting box, then carried to the market stall.
      const withEggs = !villager.hidden && (doing === 'eggs' || villager.activity === 'eggRun');
      eggs.current.visible = withEggs;
      if (withEggs) {
        const side = villager.facing === 'left' ? -7 : villager.facing === 'down' ? -3 : 2;
        placeTopLeft(eggs.current, frames.eggs, x + side, y - 8, z + IN_FRONT);
      }
    }
    if (hay.current) {
      // An armful of hay, carried to the rack.
      const carrying = villager.activity === 'hay' && !villager.hidden;
      hay.current.visible = carrying;
      if (carrying) {
        const side = villager.facing === 'left' ? -9 : villager.facing === 'right' ? -1 : -5;
        const depth = villager.facing === 'up' ? z - IN_FRONT : z + IN_FRONT;
        placeTopLeft(hay.current, frames.hay, x + side, y - 9, depth);
      }
    }
    if (stool.current && pail.current) {
      // Milking: on his stool, the pail under the cow.
      const milking = doing === 'milk' && pasture.tending === 'cow';
      stool.current.visible = milking;
      pail.current.visible = milking;
      if (milking) {
        placeTopLeft(stool.current, frames.stool, x - 5, y - 6, z - IN_FRONT);
        // (Seen from behind, at the shelter: the pail beside him.)
        const up = villager.facing === 'up';
        placeTopLeft(pail.current, frames.pail, x + (up ? 5 : -13), y - (up ? 5 : 1), z + IN_FRONT);
      }
    }
    if (brush.current) {
      // Long strokes down the llama's neck (only once it stands there), the handle in his hand.
      const brushing = doing === 'brush' && pasture.tending === 'llama';
      brush.current.visible = brushing;
      if (brushing) {
        const stroke = Math.round(Math.sin(t * Math.PI * 2 * BRUSH_HZ) * BRUSH_STROKE_PX);
        // (Seen from behind, at the shelter: held upright, reaching up past his shoulder.)
        const up = villager.facing === 'up';
        brush.current.rotation.z = up ? Math.PI / 2 : 0;
        placeTopLeft(
          brush.current,
          frames.brush,
          x + (up ? 1 : 2),
          y - (up ? 15 : 8) + stroke,
          z + IN_FRONT,
        );
      }
    }
    if (letter.current && letters.current) {
      // The postman: a letter in his hand at each stop; a bundle of them at the post office.
      const posting = doing === 'deliver' || doing === 'mail' || doing === 'sort';
      const single = posting && post !== null && post.posting > 0;
      letter.current.visible = single;
      letters.current.visible = posting && !single;
      if (posting) {
        const side = villager.facing === 'left' ? -10 : villager.facing === 'up' ? 3 : 4;
        const mesh = single ? letter.current : letters.current;
        const frame = single ? frames.letter : frames.letters;
        placeTopLeft(mesh, frame, x + side, y - (villager.facing === 'up' ? 11 : 9), z + IN_FRONT);
      }
    }
    if (sandwich.current) {
      const eating = doing === 'lunch';
      sandwich.current.visible = eating;
      if (eating) {
        const bite = (t % BITE_SECONDS) / BITE_SECONDS < BITE_SHARE ? BITE_LIFT_PX : 0;
        // (Sitting, the sprite is lifted onto the seat.)
        const up = bite + (villager.sitting ? SANDWICH_ABOVE_FEET_PX : SANDWICH_STANDING_PX);
        placeTopLeft(sandwich.current, frames.sandwich, x - 3, y - up, z + IN_FRONT);
      }
    }
    if (book.current) {
      const reading = (doing === 'read' || doing === 'owl') && villager.sitting !== null;
      book.current.visible = reading;
      if (reading) {
        placeTopLeft(book.current, frames.book, x - 3, y - LAP_ABOVE_FEET_PX, z + IN_FRONT);
      }
    }
  });

  return (
    <group>
      <mesh ref={broom} geometry={tools.broom} material={broomMaterial} visible={false} />
      <mesh ref={heap} geometry={heaps.leaves} material={material} visible={false} />
      <mesh ref={bucket} geometry={geometries.bucket} material={material} visible={false} />
      <mesh ref={rod} geometry={geometries.rodDown} material={material} visible={false} />
      <mesh ref={bobber} geometry={geometries.bobber} material={material} visible={false} />
      <mesh ref={book} geometry={geometries.book} material={material} visible={false} />
      <mesh ref={basket} geometry={geometries.basket} material={material} visible={false} />
      <mesh ref={scoop} geometry={geometries.scoop} material={material} visible={false} />
      <mesh ref={eggs} geometry={geometries.eggs} material={material} visible={false} />
      <mesh ref={hay} geometry={geometries.hay} material={material} visible={false} />
      <mesh ref={stool} geometry={geometries.stool} material={material} visible={false} />
      <mesh ref={pail} geometry={geometries.pail} material={material} visible={false} />
      <mesh ref={letter} geometry={geometries.letter} material={material} visible={false} />
      <mesh ref={letters} geometry={geometries.letters} material={material} visible={false} />
      <mesh ref={bread} geometry={geometries.bread} material={material} visible={false} />
      <mesh ref={tackle} geometry={geometries.tackle} material={material} visible={false} />
      <mesh ref={sandwich} geometry={geometries.sandwich} material={material} visible={false} />
      <mesh ref={brush} geometry={geometries.brush} material={material} visible={false} />
    </group>
  );
}

interface ChorePropsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The brooms, buckets, rods, books and washing baskets of the villagers' day (island only). */
export function ChoreProps({ state, atlas, lighting }: ChorePropsProps): JSX.Element {
  return (
    <group>
      {state.villagers.map((villager) => (
        <ChorePropsOf
          key={villager.id}
          state={state}
          villager={villager}
          pasture={state.pasture}
          post={state.post}
          atlas={atlas}
          lighting={lighting}
        />
      ))}
    </group>
  );
}
