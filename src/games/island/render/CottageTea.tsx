import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { AtlasFrame } from '@/shared/render/atlasLayout';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { CHORE_KEYS } from '../assets/paintChoreProps';
import { STEAM_KEYS } from '../assets/paintSmoke';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/**
 * On the table top (map pixels from the table's tile top-left; its sprite rises 8 px above the
 * tile): the cup on the near end, by your chair, the teapot at the far end (the vase in between).
 */
const CUP_FROM_EDGE = 3;
const TEAPOT_FROM_EDGE = 3;
const ON_TOP_Y = -5;
/** Steam curls up from the cup: each wisp rises this far over its life, two at a time. */
const WISPS = 2;
const RISE_PX = 8;
const LIFE_SECONDS = 2;
const IN_FRONT = 0.001;

function placeTopLeft(mesh: Mesh, frame: AtlasFrame, left: number, top: number, z: number): void {
  mesh.position.set(left + frame.width / 2, worldYFromMapPx(top) - frame.height / 2, z);
}

interface CottageTeaProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Tea at the cottage table: a teapot, your cup on your side of it, steam curling up from the cup. */
export function CottageTea({ state, atlas, lighting }: CottageTeaProps): JSX.Element {
  const frames = useMemo(
    () => ({
      pot: atlas.frame(CHORE_KEYS.teapot),
      cup: atlas.frame(CHORE_KEYS.teacup),
      steam: STEAM_KEYS.map((key) => atlas.frame(key)),
    }),
    [atlas],
  );
  const geometries = useMemo(
    () => ({
      pot: createSpriteGeometry(frames.pot),
      cup: createSpriteGeometry(frames.cup),
      steam: frames.steam.map((f) => createSpriteGeometry(f)),
    }),
    [frames],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(
    () => () => {
      geometries.pot.dispose();
      geometries.cup.dispose();
      geometries.steam.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => material.dispose(), [material]);
  const pot = useRef<Mesh>(null);
  const cup = useRef<Mesh>(null);
  const wisps = useRef<(Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const tea = state.cottageTea;
    const shown = tea !== null;
    if (pot.current) pot.current.visible = shown;
    if (cup.current) cup.current.visible = shown;
    for (const w of wisps.current) if (w) w.visible = shown;
    if (!tea || !pot.current || !cup.current) return;
    const tile = ISLAND_CONFIG.map.tileSizePx;
    const { table, chair } = tea;
    const left = table.x * tile;
    const right = left + 2 * tile;
    const top = table.y * tile + ON_TOP_Y;
    const fromLeft = chair.x < table.x;
    const z = standingSpriteZ((table.y + 1) * tile) + IN_FRONT;
    const cupLeft = fromLeft ? left + CUP_FROM_EDGE : right - CUP_FROM_EDGE - frames.cup.width;
    const potLeft = fromLeft
      ? right - TEAPOT_FROM_EDGE - frames.pot.width
      : left + TEAPOT_FROM_EDGE;
    placeTopLeft(cup.current, frames.cup, cupLeft, top + 2, z);
    placeTopLeft(pot.current, frames.pot, potLeft, top, z);
    const t = clock.elapsedTime;
    wisps.current.forEach((mesh, i) => {
      if (!mesh) return;
      const age = (t / LIFE_SECONDS + i / WISPS) % 1;
      const geometry = geometries.steam[Math.floor(age * 2) % geometries.steam.length];
      if (geometry && mesh.geometry !== geometry) mesh.geometry = geometry;
      placeTopLeft(
        mesh,
        frames.steam[0] ?? frames.cup,
        cupLeft + 1,
        top - 4 - Math.round(age * RISE_PX),
        z + IN_FRONT,
      );
    });
  });

  return (
    <group>
      <mesh ref={pot} geometry={geometries.pot} material={material} visible={false} />
      <mesh ref={cup} geometry={geometries.cup} material={material} visible={false} />
      {Array.from({ length: WISPS }, (_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            wisps.current[i] = mesh;
          }}
          geometry={geometries.steam[0]}
          material={material}
          visible={false}
        />
      ))}
    </group>
  );
}
