import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import type { TilePoint } from '@/shared/engine/grid';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { DAY_OUT_KEYS, patchKey } from '../assets/paintDaysOut';
import { SOAK_RIPPLE_KEYS } from '../assets/paintHotSpring';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import { easelStage } from '../core/game/daysOut';
import { seasonOf, type GameState } from '../core/game/gameState';
import { RUG_TILES } from '../core/systems/dayOutPlaces';
import { seasonShown, SEASONS, type Season } from '../core/systems/seasons';
import { DayOutProps } from './DayOutProps';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { GROUND_DECAL_Z, SHADOW_Z, standingSpriteZ } from './worldSpace';

const TILE = ISLAND_CONFIG.map.tileSizePx;
/** Up from the bottom of its tile, where a thing's foot stands. */
const FOOT_UP_PX = 3;
/** The rings round a swimmer swap between their two sizes this often. */
const RIPPLE_SECONDS = 0.5;
/** They lie round the waterline, just before whoever makes them. */
const RIPPLE = { downPx: 2, inFront: 0.002, fromDepth: 0.2 } as const;

interface DaysOutProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** One sprite that stays where it is. */
interface Still {
  readonly key: string;
  /** Top-left (map px), and how deep. */
  readonly left: number;
  readonly top: number;
  readonly z: number;
}

const width = (atlas: SpriteAtlas, key: string): number => atlas.frame(key).width;

/** Standing in the middle of its tile. */
function standing(atlas: SpriteAtlas, key: string, tile: TilePoint): Still {
  const frame = atlas.frame(key);
  const footY = (tile.y + 1) * TILE - FOOT_UP_PX;
  const left = Math.round((tile.x + 0.5) * TILE - frame.width / 2);
  return { key, left, top: footY - frame.height, z: standingSpriteZ(footY) };
}

/** Its soft shadow (the sun stretches it to the right). */
function shadowOf(atlas: SpriteAtlas, key: string, tile: TilePoint): Still {
  const frame = atlas.frame(key);
  const footY = (tile.y + 1) * TILE - FOOT_UP_PX;
  const left = Math.round((tile.x + 0.5) * TILE - frame.width / 2) + 1;
  return { key, left, top: footY - Math.ceil(frame.height / 2), z: SHADOW_Z };
}

/** Everything of a kind, with a material of its own. */
function Stills({
  atlas,
  lighting,
  stills,
  shadow = false,
  frame,
}: Omit<DaysOutProps, 'state'> & {
  readonly stills: readonly Still[];
  readonly shadow?: boolean;
  /** Which frame they show. */
  readonly frame?: () => number;
}): JSX.Element {
  const material = useMemo(
    () => (shadow ? createShadowMaterial : createSpriteMaterial)(atlas.texture, lighting),
    [atlas, lighting, shadow],
  );
  const geometries = useMemo(
    () => stills.map(({ key }) => createSpriteGeometry(atlas.frame(key))),
    [atlas, stills],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useFrame(() => {
    if (frame) setAnimationFrame(material, frame());
  });
  return (
    <>
      {stills.map(({ key, left, top, z }, i) => (
        <mesh
          key={`${key}${String(i)}`}
          geometry={geometries[i]}
          material={material}
          ref={(mesh) => {
            if (mesh) placeTopLeft(mesh, atlas.frame(key), left, top, z);
          }}
        />
      ))}
    </>
  );
}

/**
 * Days out: the rug and the easel by the lookout, the towels and parasols on the beach, what there is to pick in
 * the woods, whatever they carry, and the rings round whoever is in for a swim (island only).
 */
export function DaysOut({ state, atlas, lighting }: DaysOutProps): JSX.Element {
  const { places } = state.daysOut;
  const painting = useRef<Group>(null);
  const beach = useRef<Group>(null);
  const shared = { atlas, lighting };
  const art = useMemo(() => {
    const { lookout, beach: shore } = places;
    const sun = shore?.sun;
    const towels = sun ? [...sun.towels.map((t) => t.goal), sun.yours] : [];
    const rugWidth = width(atlas, DAY_OUT_KEYS.rug);
    return {
      rug: lookout
        ? [
            {
              key: DAY_OUT_KEYS.rug,
              left: lookout.rug.x * TILE + (RUG_TILES * TILE - rugWidth) / 2,
              top: lookout.rug.y * TILE + 2,
              z: GROUND_DECAL_Z,
            },
          ]
        : [],
      easel: lookout ? [standing(atlas, DAY_OUT_KEYS.easel, lookout.easel)] : [],
      easelShadow: lookout ? [shadowOf(atlas, SHADOW_KEYS.medium, lookout.easel)] : [],
      towels: towels.map((t, i) => ({
        key: DAY_OUT_KEYS.towels[i % DAY_OUT_KEYS.towels.length] ?? DAY_OUT_KEYS.towels[0],
        left: t.x * TILE,
        top: (t.y - 1) * TILE,
        z: GROUND_DECAL_Z,
      })),
      parasols: (sun?.parasols ?? []).map((t, i) =>
        standing(atlas, DAY_OUT_KEYS.parasols[i % 2] ?? DAY_OUT_KEYS.parasols[0], t),
      ),
      parasolShadows: (sun?.parasols ?? []).map((t) => shadowOf(atlas, SHADOW_KEYS.large, t)),
    };
  }, [atlas, places]);
  useFrame(() => {
    if (painting.current) painting.current.visible = state.daysOut.easel;
    if (beach.current) beach.current.visible = state.daysOut.parasols;
  });
  return (
    <group>
      <group ref={painting} visible={false}>
        <Stills {...shared} stills={art.rug} />
        <Stills {...shared} stills={art.easelShadow} shadow />
        <Stills {...shared} stills={art.easel} frame={() => easelStage(state.daysOut.painted)} />
      </group>
      <group ref={beach} visible={false}>
        <Stills {...shared} stills={art.towels} />
        <Stills {...shared} stills={art.parasolShadows} shadow />
        <Stills {...shared} stills={art.parasols} />
      </group>
      <Patches state={state} {...shared} />
      <Ripples state={state} {...shared} />
      <DayOutProps state={state} {...shared} />
    </group>
  );
}

/** What grows in the woods this season, except what you have picked today. */
function Patches({ state, atlas, lighting }: DaysOutProps): JSX.Element {
  const { woods } = state.daysOut.places;
  const meshes = useRef<(Mesh | null)[]>([]);
  const shown = useRef<Season | null>(null);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const geometries = useMemo(
    () => new Map(SEASONS.map((s) => [s, createSpriteGeometry(atlas.frame(patchKey(s)))] as const)),
    [atlas],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useFrame(() => {
    const season = seasonShown(seasonOf(state, ISLAND_CONFIG));
    const geometry = geometries.get(season);
    woods.forEach(({ tile }, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      mesh.visible = !state.daysOut.picked.has(i);
      if (shown.current === season || !geometry) return;
      const { left, top, z } = standing(atlas, patchKey(season), tile);
      mesh.geometry = geometry;
      placeTopLeft(mesh, atlas.frame(patchKey(season)), left, top, z);
    });
    shown.current = season;
  });
  return (
    <>
      {woods.map(({ tile }, i) => (
        <mesh
          key={`${String(tile.x)},${String(tile.y)}`}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometries.get('spring')}
          material={material}
          visible={false}
        />
      ))}
    </>
  );
}

/** Rings on the water round whoever is in the sea (one at a time). */
function Ripples({ state, atlas, lighting }: DaysOutProps): JSX.Element {
  const ring = useRef<Mesh>(null);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const geometries = useMemo(
    () => SOAK_RIPPLE_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    [atlas],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useFrame(({ clock }) => {
    const mesh = ring.current;
    if (!mesh) return;
    const [swimmer] = state.daysOut.swimmers;
    const who = swimmer && state.villagers.find((v) => v.id === swimmer[0]);
    mesh.visible = who !== undefined && (swimmer?.[1].depth ?? 0) > RIPPLE.fromDepth;
    if (!who) return;
    const size = Math.floor(clock.elapsedTime / RIPPLE_SECONDS) % 2;
    const frame = atlas.frame(SOAK_RIPPLE_KEYS[size] ?? SOAK_RIPPLE_KEYS[0]);
    mesh.geometry = geometries[size] ?? mesh.geometry;
    const t = state.interpolation;
    const x = Math.round(who.previousX + (who.x - who.previousX) * t);
    const y = who.previousY + (who.y - who.previousY) * t;
    const footY = Math.round(playerFootY(y, ISLAND_CONFIG.player));
    const top = footY + RIPPLE.downPx - frame.height;
    const z = standingSpriteZ(footY) + RIPPLE.inFront;
    placeTopLeft(mesh, frame, x - Math.round(frame.width / 2), top, z);
  });
  return <mesh ref={ring} geometry={geometries[0]} material={material} visible={false} />;
}
