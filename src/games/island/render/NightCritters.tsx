import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { CRITTER_KEYS, FROG_FRAMES, OWL_FRAMES } from '../assets/paintCritters';
import { RAIN_RING_KEYS } from '../assets/paintWeather';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { wetness } from '../core/systems/puddles';
import { OBJECT_REGISTRY } from '../core/world/objects';
import type { World } from '../core/world/world';
import { frogSpots, owlTree } from './critterSpots';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { objectSpriteKey } from './objectSpriteKeys';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { GROUND_DECAL_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The owl comes out once it is this dark (0..1, the lamps' evening light). */
const OWL_FROM_DARK = 0.6;
/** It blinks every few seconds, and now and then turns its head for a while. */
const BLINK = { every: 4.3, for: 0.18 } as const;
const TURN = { every: 11, for: 2.5 } as const;
/** Where on its tree (from the sprite's top, as a share of its height; across from the middle). */
const PERCH = { down: 0.5, across: 0.18 } as const;
/** In front of the tree. */
const IN_FRONT = 0.01;
/** Frogs come out once the ground is this wet, and duck away from anyone this near (tiles). */
const FROGS_FROM_WET = 0.15;
const SHY_TILES = 1.6;
/** Each frog's round: a hop at its start, two croaks in the middle (seconds into the round). */
const FROG_ROUND = { base: 6.5, spread: 1.7 } as const;
const HOP = { for: 0.45, heightPx: 3 } as const;
const CROAKS = [
  [2.2, 2.6],
  [2.9, 3.3],
] as const;
/** After a hop, a ring spreads on the water beside it for this long. */
const RING_SECONDS = 0.9;

interface NightCrittersProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** An owl in a tree by the village at night, its eyes catching the light; frogs by the lake after rain. */
export function NightCritters({ world, state, atlas, lighting }: NightCrittersProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const owlFrame = atlas.frame(CRITTER_KEYS.owl);
  const frogFrame = atlas.frame(CRITTER_KEYS.frog);
  const perch = useMemo(() => {
    const tree = owlTree(world);
    if (!tree) return null;
    const treeFrame = atlas.frame(objectSpriteKey(world, tree, atlas));
    const footY = (tree.y + 1) * tile;
    const middleX = (tree.x + OBJECT_REGISTRY[tree.kind].footprint.width / 2) * tile;
    return {
      x: Math.round(middleX + treeFrame.width * PERCH.across),
      y: Math.round(footY - treeFrame.height * (1 - PERCH.down)),
      z: standingSpriteZ(footY) + IN_FRONT,
    };
  }, [world, atlas, tile]);
  const frogs = useMemo(() => frogSpots(world), [world]);
  const geometries = useMemo(
    () => ({
      owl: createSpriteGeometry(owlFrame),
      eyes: createSpriteGeometry(atlas.frame(CRITTER_KEYS.owlEyes)),
      frog: createSpriteGeometry(frogFrame),
      rings: RAIN_RING_KEYS.map((k) => createSpriteGeometry(atlas.frame(k))),
    }),
    [atlas, owlFrame, frogFrame],
  );
  const owlMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const eyeMaterial = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const frogMaterials = useMemo(
    () => frogs.map(() => createSpriteMaterial(atlas.texture, lighting)),
    [frogs, atlas, lighting],
  );
  const ringMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.owl.dispose();
      geometries.eyes.dispose();
      geometries.frog.dispose();
      geometries.rings.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => owlMaterial.dispose(), [owlMaterial]);
  useEffect(() => () => eyeMaterial.dispose(), [eyeMaterial]);
  useEffect(() => () => frogMaterials.forEach((m) => m.dispose()), [frogMaterials]);
  useEffect(() => () => ringMaterial.dispose(), [ringMaterial]);
  const owl = useRef<Mesh>(null);
  const eyes = useRef<Mesh>(null);
  const frogMeshes = useRef<(Mesh | null)[]>([]);
  const ringMeshes = useRef<(Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // The owl.
    const night = perch !== null && lighting.uLightsOn.value >= OWL_FROM_DARK;
    if (owl.current) owl.current.visible = night;
    if (eyes.current) eyes.current.visible = night;
    if (night && perch && owl.current && eyes.current) {
      const turned = t % TURN.every < TURN.for;
      const blinking = !turned && t % BLINK.every < BLINK.for;
      const frame = turned ? OWL_FRAMES.turn : blinking ? OWL_FRAMES.blink : OWL_FRAMES.look;
      setAnimationFrame(owlMaterial, frame);
      setAnimationFrame(eyeMaterial, frame);
      const position: [number, number, number] = [
        perch.x,
        worldYFromMapPx(perch.y) - owlFrame.height / 2,
        perch.z,
      ];
      owl.current.position.set(...position);
      eyes.current.position.set(position[0], position[1], perch.z + IN_FRONT / 10);
    }
    // The frogs: out after rain, shy of anyone close.
    const wet = wetness(state.weather, ISLAND_CONFIG.afterRain) >= FROGS_FROM_WET;
    const player = state.mapId === 'island' ? state.player : null;
    frogs.forEach((spot, i) => {
      const mesh = frogMeshes.current[i];
      const ring = ringMeshes.current[i];
      const material = frogMaterials[i];
      if (!mesh || !ring || !material) return;
      const x = (spot.tile.x + 0.5) * tile;
      const y = (spot.tile.y + 0.5) * tile;
      const near = player !== null && Math.hypot(player.x - x, player.y - y) < SHY_TILES * tile;
      mesh.visible = wet && !near;
      const round = FROG_ROUND.base + i * FROG_ROUND.spread;
      const into = (t + i * 2.1) % round;
      ring.visible = mesh.visible && into >= HOP.for && into < HOP.for + RING_SECONDS;
      if (!mesh.visible) return;
      const hopping = into < HOP.for;
      const croaking = CROAKS.some(([from, to]) => into >= from && into < to);
      setAnimationFrame(
        material,
        hopping ? FROG_FRAMES.hop : croaking ? FROG_FRAMES.croak : FROG_FRAMES.sit,
      );
      const lift = hopping ? Math.round(Math.sin((into / HOP.for) * Math.PI) * HOP.heightPx) : 0;
      mesh.position.set(
        x,
        worldYFromMapPx(y - lift) + frogFrame.height / 2 - 4,
        standingSpriteZ(y),
      );
      if (ring.visible) {
        const age = (into - HOP.for) / RING_SECONDS;
        const geometry =
          geometries.rings[
            Math.min(geometries.rings.length - 1, Math.floor(age * geometries.rings.length))
          ];
        if (geometry && ring.geometry !== geometry) ring.geometry = geometry;
        ring.position.set(
          (spot.water.x + 0.5) * tile,
          worldYFromMapPx((spot.water.y + 0.5) * tile),
          GROUND_DECAL_Z,
        );
      }
    });
  });

  return (
    <group>
      <mesh ref={owl} geometry={geometries.owl} material={owlMaterial} visible={false} />
      <mesh ref={eyes} geometry={geometries.eyes} material={eyeMaterial} visible={false} />
      {frogs.map((_, i) => (
        <group key={i}>
          <mesh
            ref={(mesh) => {
              frogMeshes.current[i] = mesh;
            }}
            geometry={geometries.frog}
            material={frogMaterials[i]}
            visible={false}
          />
          <mesh
            ref={(mesh) => {
              ringMeshes.current[i] = mesh;
            }}
            geometry={geometries.rings[0]}
            material={ringMaterial}
            visible={false}
          />
        </group>
      ))}
    </group>
  );
}
