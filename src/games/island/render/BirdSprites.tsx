import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BIRD_FRAMES, birdKey, GULL_KEYS } from '../assets/paintBirds';
import { bubbleKey } from '../assets/paintBubbles';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { seasonLife } from '../core/systems/seasons';
import type { Bird } from '../core/systems/birds';
import { gullPose, gullSpots } from './gullFlight';
import { createFlyer, flightOff, stepFlyer } from './comeAndGo';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { within } from './waterLights';
import { FLYING_Z, SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Seagulls fly above the little birds (`FLYING_Z`), below the mist and clouds. */
const GULL_Z = 45;
/** Seagulls fly high: their shadow falls this far below them on the water. */
const GULL_SHADOW_DROP_PX = 22;
/** A song balloon floats this far above and beside a bird, over everything else. */
const SONG_ABOVE_PX = 16;
const SONG_BESIDE_PX = 4;
const SONG_Z = 40;
/** Wing beats while flying; pecks and blinks while idling. */
const FLAP_SECONDS = 0.09;
const PECK_SECONDS = 0.28;
const BLINK_EVERY_SECONDS = 3.1;
const BLINK_SECONDS = 0.14;

function birdFrame(bird: Bird, seconds: number, flyingOff: boolean): number {
  if (flyingOff || bird.flight?.kind === 'fly') {
    return Math.floor(seconds / FLAP_SECONDS) % 2 === 0
      ? BIRD_FRAMES.wingsUp
      : BIRD_FRAMES.wingsDown;
  }
  if (bird.flight) return BIRD_FRAMES.stand;
  if (bird.idle === 'huddle') return BIRD_FRAMES.fluffed;
  const offset = bird.id * 0.7;
  if (bird.idle === 'peck' && Math.floor((seconds + offset) / PECK_SECONDS) % 3 === 0) {
    return BIRD_FRAMES.peck;
  }
  return (seconds + offset) % BLINK_EVERY_SECONDS < BLINK_SECONDS
    ? BIRD_FRAMES.blink
    : BIRD_FRAMES.stand;
}

interface BirdSpriteProps {
  readonly bird: Bird;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  readonly awake: () => boolean;
}

function BirdSprite({ bird, state, atlas, lighting, awake }: BirdSpriteProps): JSX.Element {
  const meshRef = useRef<Mesh>(null);
  const shadowRef = useRef<Mesh>(null);
  const frame = atlas.frame(birdKey(bird.color));
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowGeometry = useMemo(
    () => createSpriteGeometry(atlas.frame(SHADOW_KEYS.tiny)),
    [atlas],
  );
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowGeometry.dispose(), [shadowGeometry]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  const songRef = useRef<Mesh>(null);
  const songGeometry = useMemo(() => createSpriteGeometry(atlas.frame(bubbleKey('note'))), [atlas]);
  const songMaterial = useMemo(() => createSpriteMaterial(atlas.texture), [atlas]);
  useEffect(() => () => songGeometry.dispose(), [songGeometry]);
  useEffect(() => () => songMaterial.dispose(), [songMaterial]);

  const flyer = useMemo(() => createFlyer(), []);

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    const shadow = shadowRef.current;
    const song = songRef.current;
    if (!mesh || !shadow || !song) return;
    // (Off to its roost at dusk, back in the morning.)
    stepFlyer(flyer, awake(), delta, bird.id);
    const off = flightOff(flyer, bird.id);
    mesh.visible = off.visible;
    shadow.visible = !off.flying;
    song.visible = !off.flying && bird.song > 0;
    if (!off.visible) return;
    setAnimationFrame(material, birdFrame(bird, clock.elapsedTime, off.flying));
    const t = state.interpolation;
    const x = Math.round(bird.previousX + (bird.x - bird.previousX) * t);
    const footY = Math.round(bird.previousY + (bird.y - bird.previousY) * t);
    const flight = bird.flight;
    const lift = flight ? Math.round(Math.sin(Math.PI * flight.t) * flight.height) : 0;
    mesh.scale.x = bird.facing === 'right' ? -1 : 1;
    mesh.position.set(
      Math.round(x + off.dx),
      worldYFromMapPx(footY - lift - Math.round(off.lift)) + frame.height / 2,
      off.flying || flight?.kind === 'fly' ? FLYING_Z : standingSpriteZ(footY),
    );
    shadow.position.set(x, worldYFromMapPx(footY), SHADOW_Z);
    // Singing, coming out from shelter after rain: a note balloon over its head.
    song.position.set(x + SONG_BESIDE_PX, worldYFromMapPx(footY - lift - SONG_ABOVE_PX), SONG_Z);
  });

  return (
    <>
      <mesh ref={shadowRef} geometry={shadowGeometry} material={shadowMaterial} />
      <mesh ref={meshRef} geometry={geometry} material={material} />
      <mesh ref={songRef} geometry={songGeometry} material={songMaterial} visible={false} />
    </>
  );
}

interface SeagullsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  readonly awake: () => boolean;
}

function Seagulls({ state, atlas, lighting, awake }: SeagullsProps): JSX.Element {
  const settings = ISLAND_CONFIG.birds;
  const spots = useMemo(
    () =>
      settings.enabled ? gullSpots(state.world, settings.gulls, ISLAND_CONFIG.map.tileSizePx) : [],
    [state.world, settings],
  );
  const geometries = useMemo(
    () => ({
      glide: createSpriteGeometry(atlas.frame(GULL_KEYS.glide)),
      flap: createSpriteGeometry(atlas.frame(GULL_KEYS.flap)),
      shadow: createSpriteGeometry(atlas.frame(SHADOW_KEYS.tiny)),
    }),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting, true),
    [atlas, lighting],
  );
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  // Two meshes per gull: its shadow, then the gull.
  const meshes = useRef<(Mesh | null)[]>([]);

  const flyers = useMemo(() => spots.map(() => createFlyer()), [spots]);

  useFrame(({ clock }, delta) => {
    const about = awake();
    spots.forEach((spot, i) => {
      const shadow = meshes.current[i * 2];
      const gull = meshes.current[i * 2 + 1];
      const flyer = flyers[i];
      if (!shadow || !gull || !flyer) return;
      stepFlyer(flyer, about, delta, i);
      const off = flightOff(flyer, i);
      shadow.visible = !off.flying;
      gull.visible = off.visible;
      if (!off.visible) return;
      const pose = gullPose(spot, clock.elapsedTime, settings);
      const geometry = pose.flapping ? geometries.flap : geometries.glide;
      if (gull.geometry !== geometry) gull.geometry = geometry;
      const x = Math.round(pose.x + off.dx);
      const y = Math.round(pose.y - off.lift);
      gull.position.set(x + 0.5, worldYFromMapPx(y) - 0.5, GULL_Z);
      shadow.position.set(x + 4, worldYFromMapPx(y + GULL_SHADOW_DROP_PX), SHADOW_Z);
    });
  });

  return (
    <group>
      {spots.flatMap((_, i) => [
        <mesh
          key={`shadow:${String(i)}`}
          ref={(mesh) => {
            meshes.current[i * 2] = mesh;
          }}
          geometry={geometries.shadow}
          material={shadowMaterial}
        />,
        <mesh
          key={`gull:${String(i)}`}
          ref={(mesh) => {
            meshes.current[i * 2 + 1] = mesh;
          }}
          geometry={geometries.glide}
          material={material}
        />,
      ])}
    </group>
  );
}

interface BirdSpritesProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /** The time of day the scene shows: birds are out by day only. */
  readonly sceneTime: () => number;
  /** True while it rains: the seagulls go (the little birds shelter, see `birds.ts`). */
  readonly raining: () => boolean;
}

/** The village's little birds and the seagulls over the sea (island only, by day). */
export function BirdSprites({
  state,
  atlas,
  lighting,
  sceneTime,
  raining,
}: BirdSpritesProps): JSX.Element {
  const awake = (): boolean => within(sceneTime(), ISLAND_CONFIG.birds.awake);
  const birdsShare = (): number => seasonLife(seasonOf(state, ISLAND_CONFIG)).birds;
  return (
    <group>
      {state.birds.map((bird) => (
        <BirdSprite
          key={bird.id}
          bird={bird}
          state={state}
          atlas={atlas}
          lighting={lighting}
          // (In winter, every other little bird is away.)
          awake={() => awake() && (bird.id % 2 === 0 || birdsShare() >= 1)}
        />
      ))}
      <Seagulls
        state={state}
        atlas={atlas}
        lighting={lighting}
        awake={() => awake() && !raining()}
      />
    </group>
  );
}
