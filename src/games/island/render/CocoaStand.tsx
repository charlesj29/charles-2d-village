import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { COCOA_KEYS, COCOA_POT } from '../assets/paintCocoa';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import { cocoaStandNow } from '../core/game/cocoaCup';
import { villageTime, type GameState } from '../core/game/gameState';
import { cocoaIsHot } from '../core/systems/cocoaStand';
import type { LightingUniforms } from './lighting';
import { putOut, shine } from './nightLight';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial } from './spriteMaterial';
import { wispAt } from './steamWisps';
import { useLightSources } from './useLightSources';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

interface CocoaStandProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The table's feet are this far above the bottom of its tile (px): whoever stands beside it is in front. */
const FOOT_UP_PX = 5;
/** Where curls of steam leave the pot (px along it from its middle), and when in turn. */
const WISPS = [
  { dx: -4, phase: 0 },
  { dx: 0, phase: 0.55 },
  { dx: 3, phase: 0.28 },
] as const;
const RISE_PX = 12;
const IN_FRONT = 0.002;
/** The embers under the pot light the snow round it after dark: as bright as this (1: a lamp post). */
const EMBERS = 0.9;

/** The cocoa stand on the bank by the rink, out while the lake is frozen; it steams while it's hot. */
export function CocoaStand({ state, atlas, lighting }: CocoaStandProps): JSX.Element | null {
  const { stand } = state.cocoa;
  const frame = atlas.frame(COCOA_KEYS.stand);
  const steamFrame = atlas.frame(COCOA_KEYS.steam[0]);
  const geometries = useMemo(
    () => ({
      stand: createSpriteGeometry(frame),
      shadow: createSpriteGeometry(atlas.frame(SHADOW_KEYS.medium)),
      steam: COCOA_KEYS.steam.map((key) => createSpriteGeometry(atlas.frame(key))),
    }),
    [atlas, frame],
  );
  useEffect(
    () => () => {
      geometries.stand.dispose();
      geometries.shadow.dispose();
      geometries.steam.forEach((g) => g.dispose());
    },
    [geometries],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  const lights = useLightSources(lighting, 1);
  const group = useRef<Group>(null);
  const wisps = useRef<(Mesh | null)[]>([]);

  const tile = ISLAND_CONFIG.map.tileSizePx;
  const x = stand ? (stand.tile.x + 0.5) * tile : 0;
  const footY = stand ? (stand.tile.y + 1) * tile - FOOT_UP_PX : 0;
  const left = x - frame.width / 2;
  const top = footY - frame.height;
  const z = standingSpriteZ(footY);

  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.visible = cocoaStandNow(state) !== null;
    if (!group.current.visible) {
      putOut(lights[0]);
      return;
    }
    const hot = cocoaIsHot(villageTime(state), ISLAND_CONFIG.cocoa);
    const dark = lighting.uLightsOn.value;
    const { strength, handLanternPx } = ISLAND_CONFIG.lamplight;
    const light = hot ? strength * EMBERS * dark : 0;
    shine(lights[0], { x, y: footY - 2 }, handLanternPx, light);
    WISPS.forEach(({ dx, phase }, i) => {
      const mesh = wisps.current[i];
      if (!mesh) return;
      const wisp = hot ? wispAt(clock.elapsedTime, phase, RISE_PX) : null;
      mesh.visible = wisp !== null;
      if (!wisp) return;
      mesh.geometry = geometries.steam[wisp.shape] ?? mesh.geometry;
      const wispTop = top + COCOA_POT.y - steamFrame.height - wisp.risePx;
      placeTopLeft(mesh, steamFrame, left + COCOA_POT.x + dx - 1, wispTop, z + IN_FRONT);
    });
  });

  if (!stand) return null;
  return (
    <group ref={group} visible={false}>
      <mesh
        geometry={geometries.shadow}
        material={shadowMaterial}
        position={[x + 1, worldYFromMapPx(footY), SHADOW_Z]}
      />
      <mesh
        geometry={geometries.stand}
        material={material}
        position={[x, worldYFromMapPx(footY) + frame.height / 2, z]}
      />
      {WISPS.map(({ phase }, i) => (
        <mesh
          key={phase}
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
