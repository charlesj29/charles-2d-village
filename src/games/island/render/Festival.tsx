import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import { Object3D, type Group, type InstancedMesh, type Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import {
  FESTIVAL_COLOURS,
  FESTIVAL_KEYS,
  FIREWORK_COLOURS,
  FIREWORK_FRAMES,
} from '../assets/paintFestival';
import { ISLAND_CONFIG } from '../core/config';
import { villageTime, type GameState } from '../core/game/gameState';
import { duringTimes } from '../core/systems/dayNight';
import { festivalEvening } from '../core/systems/festival';
import type { World } from '../core/world/world';
import { festivalStrings } from './festivalStrings';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { putOut, shine } from './nightLight';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, showAnimationFrameAt } from './spriteMaterial';
import { useLightSources } from './useLightSources';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Strings and what hangs on them go over everyone under them; fireworks over everything. */
const STRING_Z = 40;
/** A festival pole stands in the middle of its tile, its foot a little above the tile's bottom. */
const POLE_TIE_X = 8;
const POLE_FOOT_UP = 4;
const FIREWORK_Z = 45;
/** At most this many bursts in the sky at once, each lasting this long (seconds). */
const BURSTS = 4;
const BURST_SECONDS = 1.2;
/** Before it bursts, the rocket goes up for this long, from this far below (map pixels). */
const RISE = { seconds: 0.5, px: 50 } as const;
const ROCKET_FLICKER_SECONDS = 0.08;
/** Where bursts open, round the well (map pixels): this far to each side, this high above it. */
const SKY = { side: 90, low: 40, high: 150 } as const;
/** The sparkler is held up in a child's hand (from their feet), and flickers this fast. */
const SPARKLER_HAND = { x: 4, y: -20 } as const;
const SPARKLER_FLICKER_SECONDS = 0.12;
const CHILDREN = ['kid', 'friend'] as const;
/** The lanterns hang this high over the ground they light (px), and are softer than a lamp (1). */
const LANTERN_OVER_PX = 16;
const LANTERN_BRIGHTNESS = 0.5;
const SPARKLER_BRIGHTNESS = 0.8;

/** Small whole-number hash: a burst's place and colour. */
const hash = (n: number): number => {
  let h = (n * 2654435761) >>> 0;
  h ^= h >>> 15;
  return Math.imul(h, 2246822519) >>> 0;
};

interface FestivalProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * A festival evening's lanterns and flags strung across the plaza, fireworks over it at the end
 * of the evening, and the children's sparklers. Lanterns, sparks and fireworks give off their own light.
 */
export function Festival({ world, state, atlas, lighting }: FestivalProps): JSX.Element {
  const settings = ISLAND_CONFIG.festival;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const poles = state.routinePlaces.festival.poles;
  const strings = useMemo(
    () => festivalStrings(world, tile, FESTIVAL_COLOURS, poles),
    [world, tile, poles],
  );
  const poleFrame = atlas.frame(FESTIVAL_KEYS.pole);
  const well = useMemo(() => world.objects.find((o) => o.kind === 'well'), [world]);
  const keys = useMemo(
    () => ({
      lanterns: Array.from({ length: FESTIVAL_COLOURS }, (_, i) => FESTIVAL_KEYS.lantern(i)),
      flags: Array.from({ length: FESTIVAL_COLOURS }, (_, i) => FESTIVAL_KEYS.flag(i)),
      bursts: Array.from({ length: FIREWORK_COLOURS * FIREWORK_FRAMES }, (_, i) =>
        FESTIVAL_KEYS.firework(Math.floor(i / FIREWORK_FRAMES), i % FIREWORK_FRAMES),
      ),
    }),
    [],
  );
  const geometries = useMemo(
    () => ({
      dot: createSpriteGeometry(atlas.frame(FESTIVAL_KEYS.dot)),
      lanterns: keys.lanterns.map((k) => createSpriteGeometry(atlas.frame(k))),
      flags: keys.flags.map((k) => createSpriteGeometry(atlas.frame(k))),
      bursts: keys.bursts.map((k) => createSpriteGeometry(atlas.frame(k))),
      sparkler: createSpriteGeometry(atlas.frame(FESTIVAL_KEYS.sparkler)),
      rocket: createSpriteGeometry(atlas.frame(FESTIVAL_KEYS.rocket)),
      pole: createSpriteGeometry(atlas.frame(FESTIVAL_KEYS.pole)),
    }),
    [atlas, keys],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const lit = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const sparkMaterial = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const rocketMaterial = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(
    () => () => {
      geometries.dot.dispose();
      geometries.sparkler.dispose();
      geometries.rocket.dispose();
      geometries.pole.dispose();
      [...geometries.lanterns, ...geometries.flags, ...geometries.bursts].forEach((g) =>
        g.dispose(),
      );
    },
    [geometries],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => lit.dispose(), [lit]);
  useEffect(() => () => sparkMaterial.dispose(), [sparkMaterial]);
  useEffect(() => () => rocketMaterial.dispose(), [rocketMaterial]);
  const lanterns = useMemo(
    () => strings.hangings.filter(({ kind }) => kind === 'lantern'),
    [strings],
  );
  const lanternLights = useLightSources(lighting, lanterns.length);
  const sparklerLights = useLightSources(lighting, CHILDREN.length);
  const group = useRef<Group>(null);
  const dots = useRef<InstancedMesh>(null);
  const hangings = useRef<(Mesh | null)[]>([]);
  const bursts = useRef<(Mesh | null)[]>([]);
  const rockets = useRef<(Mesh | null)[]>([]);
  const sparklers = useRef<(Mesh | null)[]>([]);

  // The strings never move: placed once.
  useEffect(() => {
    const batch = dots.current;
    if (!batch) return;
    const placer = new Object3D();
    strings.dots.forEach((dot, i) => {
      placer.position.set(dot.x + 0.5, worldYFromMapPx(dot.y + 0.5), STRING_Z);
      placer.updateMatrix();
      batch.setMatrixAt(i, placer.matrix);
    });
    batch.instanceMatrix.needsUpdate = true;
  }, [strings]);

  useFrame(({ clock }) => {
    const time = villageTime(state);
    const festival = festivalEvening(state.day, settings);
    const dry = !state.rainSense.raining;
    const up = festival && duringTimes(time, settings.decorated);
    if (group.current) group.current.visible = up;
    const { strength, festivalPx, handLanternPx } = ISLAND_CONFIG.lamplight;
    const dark = strength * lighting.uLightsOn.value;
    lanterns.forEach(({ x, y }, i) => {
      const at = { x, y: y + LANTERN_OVER_PX };
      shine(lanternLights[i], at, festivalPx, up ? LANTERN_BRIGHTNESS * dark : 0);
    });
    // Fireworks at the end of the evening, one after another, each somewhere new.
    const sky = festival && dry && well !== undefined && duringTimes(time, settings.fireworks);
    const t = clock.elapsedTime;
    const every = settings.fireworkEverySeconds;
    showAnimationFrameAt(rocketMaterial, t, ROCKET_FLICKER_SECONDS, 2);
    bursts.current.forEach((mesh, slot) => {
      const rocket = rockets.current[slot];
      if (!mesh || !rocket) return;
      const n = Math.floor(t / every) - slot;
      const age = t - n * every;
      // Up it goes (its tail sparkling), then it bursts, and the sparks fall.
      rocket.visible = sky && age < RISE.seconds;
      const burstAge = age - RISE.seconds;
      mesh.visible = sky && burstAge >= 0 && burstAge < BURST_SECONDS;
      if ((!mesh.visible && !rocket.visible) || !well) return;
      const h = hash(n);
      const x = Math.round((well.x + 1) * tile + ((h >>> 4) % (SKY.side * 2)) - SKY.side);
      const y = Math.round(well.y * tile - SKY.low - ((h >>> 12) % (SKY.high - SKY.low)));
      if (rocket.visible) {
        const below = Math.round(RISE.px * (1 - age / RISE.seconds));
        rocket.position.set(x, worldYFromMapPx(y + below), FIREWORK_Z);
        return;
      }
      const frame = Math.min(
        FIREWORK_FRAMES - 1,
        Math.floor((burstAge / BURST_SECONDS) * FIREWORK_FRAMES),
      );
      const geometry = geometries.bursts[(h % FIREWORK_COLOURS) * FIREWORK_FRAMES + frame];
      if (geometry && mesh.geometry !== geometry) mesh.geometry = geometry;
      mesh.position.set(x, worldYFromMapPx(y), FIREWORK_Z);
    });
    // The children's sparklers, once the evening comes.
    const sparkling =
      festival && dry && duringTimes(time, [settings.decorated[0], settings.sparklerUntil]);
    if (sparkling) showAnimationFrameAt(sparkMaterial, t, SPARKLER_FLICKER_SECONDS, 2);
    CHILDREN.forEach((who, i) => {
      const mesh = sparklers.current[i];
      if (!mesh) return;
      const child = state.playmates?.[who];
      mesh.visible = sparkling && child !== undefined && child !== null && !child.hidden;
      const light = sparklerLights[i];
      if (!mesh.visible || !child) {
        putOut(light);
        return;
      }
      shine(light, child, handLanternPx, SPARKLER_BRIGHTNESS * dark);
      mesh.position.set(
        Math.round(child.x) + SPARKLER_HAND.x,
        worldYFromMapPx(Math.round(child.y) + SPARKLER_HAND.y),
        FIREWORK_Z,
      );
    });
  });

  return (
    <group>
      <group ref={group} visible={false}>
        <instancedMesh
          ref={dots}
          args={[geometries.dot, material, Math.max(1, strings.dots.length)]}
          count={strings.dots.length}
        />
        {poles.flat().map((p, i) => (
          <mesh
            key={`pole${String(i)}`}
            geometry={geometries.pole}
            material={material}
            position={[
              p.x * tile + POLE_TIE_X,
              worldYFromMapPx((p.y + 1) * tile - POLE_FOOT_UP) + poleFrame.height / 2,
              standingSpriteZ((p.y + 1) * tile - POLE_FOOT_UP),
            ]}
          />
        ))}
        {strings.hangings.map((h, i) => (
          <mesh
            key={i}
            ref={(mesh) => {
              hangings.current[i] = mesh;
            }}
            geometry={(h.kind === 'lantern' ? geometries.lanterns : geometries.flags)[h.colour]}
            material={h.kind === 'lantern' ? lit : material}
            position={[
              h.x + 0.5,
              worldYFromMapPx(h.y) - (h.kind === 'lantern' ? 3 : 1.5),
              STRING_Z + 0.1,
            ]}
          />
        ))}
      </group>
      {Array.from({ length: BURSTS }, (_, i) => (
        <group key={i}>
          <mesh
            ref={(mesh) => {
              bursts.current[i] = mesh;
            }}
            geometry={geometries.bursts[0]}
            material={lit}
            visible={false}
          />
          <mesh
            ref={(mesh) => {
              rockets.current[i] = mesh;
            }}
            geometry={geometries.rocket}
            material={rocketMaterial}
            visible={false}
          />
        </group>
      ))}
      {CHILDREN.map((who, i) => (
        <mesh
          key={who}
          ref={(mesh) => {
            sparklers.current[i] = mesh;
          }}
          geometry={geometries.sparkler}
          material={sparkMaterial}
          visible={false}
        />
      ))}
    </group>
  );
}
