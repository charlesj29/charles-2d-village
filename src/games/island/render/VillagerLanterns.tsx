import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { CHORE_KEYS } from '../assets/paintChoreProps';
import { HAND_LANTERN_KEY } from '../assets/paintHandLantern';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import type { GameState } from '../core/game/gameState';
import { carriesLantern } from '../core/systems/lantern';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createMistMaterial, createSpriteMaterial, setMistOpacity } from './spriteMaterial';
import { GROUND_DECAL_Z, standingSpriteZ } from './worldSpace';

/** Lanterns come out once the lights are this far on (the lamp posts' and windows' dusk). */
const DARK_ENOUGH = 0.35;
/** Where the lantern hangs (its top-left, from the feet): at the hand on the side they face. */
const HELD_BY_FACING = {
  left: [-8, -9],
  right: [3, -9],
  down: [3, -9],
  up: [-8, -9],
} as const satisfies Record<string, readonly [number, number]>;
/** Walking, it swings: up a pixel every other step. */
const SWING_SECONDS = 0.2;
/** Its light on the ground round their feet, in full dark. */
const GLOW_OPACITY = 0.9;
const GLOW_Z = GROUND_DECAL_Z + 0.1;
const IN_FRONT = 0.002;

interface LanternOfProps {
  readonly state: GameState;
  readonly villager: Villager;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

function LanternOf({ state, villager, atlas, lighting }: LanternOfProps): JSX.Element {
  const lanternFrame = atlas.frame(HAND_LANTERN_KEY);
  const glowFrame = atlas.frame(CHORE_KEYS.lanternGlow);
  const lanternGeometry = useMemo(() => createSpriteGeometry(lanternFrame), [lanternFrame]);
  const glowGeometry = useMemo(() => createSpriteGeometry(glowFrame), [glowFrame]);
  // It shines by itself (untinted by the night); its glow fades in with the dark.
  const lit = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const glowMaterial = useMemo(() => createMistMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => lanternGeometry.dispose(), [lanternGeometry]);
  useEffect(() => () => glowGeometry.dispose(), [glowGeometry]);
  useEffect(() => () => lit.dispose(), [lit]);
  useEffect(() => () => glowMaterial.dispose(), [glowMaterial]);
  const lantern = useRef<Mesh>(null);
  const glow = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const dark = lighting.uLightsOn.value;
    const carried = carriesLantern(villager, dark >= DARK_ENOUGH);
    if (lantern.current) lantern.current.visible = carried;
    if (glow.current) glow.current.visible = carried;
    setMistOpacity(glowMaterial, carried ? GLOW_OPACITY * dark : 0);
    if (!carried || !lantern.current || !glow.current) return;
    // Where the villager is drawn (between logic steps), so the lantern keeps to their hand.
    const at = state.interpolation;
    const smoothY = villager.previousY + (villager.y - villager.previousY) * at;
    const x = Math.round(villager.previousX + (villager.x - villager.previousX) * at);
    const y = Math.round(smoothY);
    const feetZ = standingSpriteZ(Math.round(playerFootY(smoothY, ISLAND_CONFIG.player)));
    const [dx, dy] = HELD_BY_FACING[villager.facing];
    const swing = villager.moving && Math.floor(clock.elapsedTime / SWING_SECONDS) % 2 === 0;
    // Seen from behind, it's carried in front of them, half hidden.
    const z = villager.facing === 'up' ? feetZ - IN_FRONT : feetZ + IN_FRONT;
    placeTopLeft(lantern.current, lanternFrame, x + dx, y + dy - (swing ? 1 : 0), z);
    const lanternX = x + dx + Math.floor(lanternFrame.width / 2);
    placeTopLeft(
      glow.current,
      glowFrame,
      lanternX - glowFrame.width / 2,
      y - glowFrame.height / 2,
      GLOW_Z,
    );
  });

  return (
    <group>
      <mesh ref={glow} geometry={glowGeometry} material={glowMaterial} visible={false} />
      <mesh ref={lantern} geometry={lanternGeometry} material={lit} visible={false} />
    </group>
  );
}

interface VillagerLanternsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The villagers' lanterns when they're out after dark (island only). */
export function VillagerLanterns({ state, atlas, lighting }: VillagerLanternsProps): JSX.Element {
  return (
    <group>
      {state.villagers.map((villager) => (
        <LanternOf
          key={villager.id}
          state={state}
          villager={villager}
          atlas={atlas}
          lighting={lighting}
        />
      ))}
    </group>
  );
}
