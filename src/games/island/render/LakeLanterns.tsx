import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import {
  LAKE_LANTERN_FLICKER,
  LAKE_LANTERN_KEYS,
  LAKE_LANTERN_SHINE_FRAMES,
} from '../assets/paintLakeLantern';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY, type Direction } from '../core/entities/player';
import { villageTime, type GameState } from '../core/game/gameState';
import { holdingLanterns } from '../core/game/lakeLanternNight';
import { lanternPose, nextPaper } from '../core/systems/lakeLanterns';
import { useIslandUiStore } from '../state';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { putOut, shine } from './nightLight';
import { createSpriteGeometry } from './spriteGeometry';
import { createMistMaterial, setAnimationFrame, setMistOpacity } from './spriteMaterial';
import { useLightSources } from './useLightSources';
import { GROUND_DECAL_Z, standingSpriteZ } from './worldSpace';

/** Its light lies on the water (and the ground), the ripples' shine over the soft glow. */
const GLOW_Z = GROUND_DECAL_Z + 0.1;
const SHINE_Z = GROUND_DECAL_Z + 0.15;
/** Held at the waist, in front of them: from the villager's feet to the lantern's middle and foot. */
const HELD: Readonly<Record<Direction, readonly [number, number]>> = {
  up: [6, -5],
  down: [0, -3],
  left: [-7, -5],
  right: [7, -5],
};
/** In front of them, or just behind if they have their back to us. */
const LAYER = 0.002;
/** The candle flickers and the ripples shift this often, each lantern out of step with the next. */
const FLICKER_SECONDS = 0.28;
const RIPPLE_SECONDS = 0.6;
const OUT_OF_STEP = 0.37;
/** Once out on the water it bobs a pixel and sways a little, slowly. */
const BOB_SECONDS = 3.4;
const SWAY_SECONDS = 17;
const SWAY_PX = 2.4;
/** The shine keeps this much of the light (ripples break it up). */
const SHINE_OPACITY = 0.62;
/** Out on the water it lights less round it: its glow and its shine on the ripples do the rest. */
const ON_WATER_LESS = 0.6;
/** The float's bottom, from the middle of the water under it (map px). */
const WATERLINE = 3;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

interface LakeLanternsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** One lantern's three sprites, and their materials (each lantern burns and fades on its own). */
interface Slot {
  readonly lantern: ReturnType<typeof createMistMaterial>;
  readonly shine: ReturnType<typeof createMistMaterial>;
  readonly glow: ReturnType<typeof createMistMaterial>;
}

/**
 * Lanterns on the lake (summer's last evening, island only): each villager on the shore holds one
 * till it's their turn, then it goes down onto the water and drifts out over it, its light on the
 * ripples, until the candle goes out.
 */
export function LakeLanterns({ state, atlas, lighting }: LakeLanternsProps): JSX.Element | null {
  const settings = ISLAND_CONFIG.lakeLanterns;
  const frames = useMemo(
    () => ({
      lantern: atlas.frame(LAKE_LANTERN_KEYS.lantern),
      shine: atlas.frame(LAKE_LANTERN_KEYS.shine),
      glow: atlas.frame(LAKE_LANTERN_KEYS.glow),
    }),
    [atlas],
  );
  const geometries = useMemo(
    () => ({
      lantern: createSpriteGeometry(frames.lantern),
      shine: createSpriteGeometry(frames.shine),
      glow: createSpriteGeometry(frames.glow),
    }),
    [frames],
  );
  // A slot for each lantern on the water, then one for each villager holding one.
  const afloatSlots = settings.most;
  const slotCount = state.lakeLanterns ? afloatSlots + state.villagers.length : 0;
  const slots = useMemo<readonly Slot[]>(
    () =>
      Array.from({ length: slotCount }, () => ({
        lantern: createMistMaterial(atlas.texture, DAYLIGHT),
        shine: createMistMaterial(atlas.texture, DAYLIGHT),
        glow: createMistMaterial(atlas.texture, DAYLIGHT),
      })),
    [atlas, slotCount],
  );
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  useEffect(
    () => () => {
      slots.forEach((slot) => [slot.lantern, slot.shine, slot.glow].forEach((m) => m.dispose()));
    },
    [slots],
  );
  const lights = useLightSources(lighting, slotCount);
  const lanterns = useRef<(Mesh | null)[]>([]);
  const shines = useRef<(Mesh | null)[]>([]);
  const glows = useRef<(Mesh | null)[]>([]);

  const hide = (slot: number): void => {
    for (const list of [lanterns, shines, glows]) {
      const mesh = list.current[slot];
      if (mesh) mesh.visible = false;
    }
    putOut(lights[slot]);
  };

  /** Puts a lantern's sprites with its middle at `x` and its foot at `foot` (map px). */
  const show = (
    slot: number,
    at: { readonly x: number; readonly foot: number; readonly z: number; readonly water: number },
    look: { readonly paper: number; readonly light: number; readonly step: number },
    seconds: number,
  ): void => {
    const lantern = lanterns.current[slot];
    const ripples = shines.current[slot];
    const glow = glows.current[slot];
    const materials = slots[slot];
    if (!lantern || !ripples || !glow || !materials) return;
    const beat = seconds + look.step * OUT_OF_STEP;
    // (Reduce motion: the candles burn steadily.)
    const steady = useIslandUiStore.getState().reduceMotion;
    const flicker = steady ? 0 : Math.floor(beat / FLICKER_SECONDS) % LAKE_LANTERN_FLICKER;
    const left = at.x - Math.floor(frames.lantern.width / 2);
    lantern.visible = look.light > 0;
    placeTopLeft(lantern, frames.lantern, left, at.foot - frames.lantern.height, at.z);
    setAnimationFrame(materials.lantern, look.paper * LAKE_LANTERN_FLICKER + flicker);
    setMistOpacity(materials.lantern, look.light);
    // On the water: its light broken up by the ripples under it.
    ripples.visible = lantern.visible && at.water > 0;
    placeTopLeft(ripples, frames.shine, left, at.foot, SHINE_Z);
    setAnimationFrame(
      materials.shine,
      Math.floor(beat / RIPPLE_SECONDS) % LAKE_LANTERN_SHINE_FRAMES,
    );
    setMistOpacity(materials.shine, SHINE_OPACITY * look.light * at.water);
    const dark = lighting.uLightsOn.value;
    glow.visible = lantern.visible && dark > 0;
    placeTopLeft(
      glow,
      frames.glow,
      at.x - frames.glow.width / 2,
      at.foot - frames.glow.height / 2,
      GLOW_Z,
    );
    // (In their hands it lights them and the shore; on the water, the glow does.)
    setMistOpacity(materials.glow, at.water * settings.glowOpacity * look.light * dark);
    const { strength, handLanternPx } = ISLAND_CONFIG.lamplight;
    const candle = (1 - at.water * ON_WATER_LESS) * look.light;
    shine(lights[slot], { x: at.x, y: at.foot - 2 }, handLanternPx, strength * candle * dark);
  };

  useFrame(({ clock }) => {
    const { lakeLanterns } = state;
    if (!lakeLanterns) return;
    const seconds = clock.elapsedTime;
    const { afloat } = lakeLanterns;
    const between = state.interpolation / ISLAND_CONFIG.loop.stepsPerSecond;
    for (let slot = 0; slot < afloatSlots; slot++) {
      const lantern = afloat[slot];
      if (!lantern) {
        hide(slot);
        continue;
      }
      const pose = lanternPose(lantern, lantern.age + between, settings);
      const phase = lantern.id * OUT_OF_STEP * Math.PI * 2;
      // (Still at first, as it's set down.)
      const loose = Math.min(1, Math.max(0, lantern.age - settings.lowerSeconds) / BOB_SECONDS);
      const bob = Math.round(
        loose * 0.5 * (1 + Math.sin((lantern.age * Math.PI * 2) / BOB_SECONDS + phase)),
      );
      const sway = loose * SWAY_PX * Math.sin((lantern.age * Math.PI * 2) / SWAY_SECONDS + phase);
      const [handX, handY] = HELD[lantern.facing];
      const down = pose.down * pose.down * (3 - 2 * pose.down);
      const x = Math.round(lerp(lantern.from.x + handX, pose.x + sway, down));
      const foot = Math.round(lerp(lantern.from.y + handY, pose.y + WATERLINE, down)) - bob;
      const z = standingSpriteZ(Math.round(pose.y));
      const water = pose.down >= 1 ? 1 : 0;
      show(
        slot,
        { x, foot, z, water },
        { paper: lantern.paper, light: pose.light, step: lantern.id },
        seconds,
      );
    }
    // Those still in the villagers' hands.
    const holding = holdingLanterns(state, villageTime(state), ISLAND_CONFIG);
    state.villagers.forEach((villager, i) => {
      const slot = afloatSlots + i;
      if (!holding.has(villager.id)) {
        hide(slot);
        return;
      }
      const [dx, dy] = HELD[villager.facing];
      const feetZ = standingSpriteZ(Math.round(playerFootY(villager.y, ISLAND_CONFIG.player)));
      show(
        slot,
        {
          x: Math.round(villager.x) + dx,
          foot: Math.round(villager.y) + dy,
          z: villager.facing === 'up' ? feetZ - LAYER : feetZ + LAYER,
          water: 0,
        },
        { paper: nextPaper(lakeLanterns, villager.id), light: 1, step: i },
        seconds,
      );
    });
  });

  if (slotCount === 0) return null;
  return (
    <group>
      {slots.map((slot, i) => (
        <group key={i}>
          <mesh
            ref={(mesh) => {
              glows.current[i] = mesh;
            }}
            geometry={geometries.glow}
            material={slot.glow}
            visible={false}
          />
          <mesh
            ref={(mesh) => {
              shines.current[i] = mesh;
            }}
            geometry={geometries.shine}
            material={slot.shine}
            visible={false}
          />
          <mesh
            ref={(mesh) => {
              lanterns.current[i] = mesh;
            }}
            geometry={geometries.lantern}
            material={slot.lantern}
            visible={false}
          />
        </group>
      ))}
    </group>
  );
}
