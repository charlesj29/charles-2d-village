import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import { Color, type Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { FOX_FRAMES, foxEyesKey, foxKey, type FoxView } from '../assets/paintFox';
import { SHADOW_KEYS } from '../assets/paintShadows';
import type { GameState } from '../core/game/gameState';
import type { FoxVisit } from '../core/systems/fox';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** How high it goes over a fence (px): its paws clear the rails. */
const LEAP_HEIGHT_PX = 12;
/** Its legs keep time with the ground: a new frame every so many px, trotting and running. */
const TROT_FRAME_PX = 4.5;
const RUN_FRAME_PX = 13;
/** Sitting, the tail flicks now and then; nose down, it looks up now and then. */
const FLICK = { every: 1.9, for: 0.3 } as const;
const LOOK_UP = { every: 2.3, for: 0.5 } as const;
/** Its eyes shine once the lamps are this bright (0..1), just in front of the fox itself. */
const EYES_FROM_DARK = 0.5;
const IN_FRONT = 0.0005;
/**
 * The night's blue would turn a red fox brown, and it is only ever out at night: its coat catches
 * this much of a warm light (0..1) on top.
 */
const COAT_GLOW = 0.36;
const WARM = new Color(1, 0.94, 0.84);
/** The feet are this far above the sprite's bottom edge. */
const FOOT_INSET_PX = 1;

function viewOf(visit: FoxVisit): FoxView {
  return visit.facing === 'up' ? 'back' : visit.facing === 'down' ? 'front' : 'side';
}

const during = (seconds: number, { every, for: lasts }: typeof FLICK | typeof LOOK_UP): boolean =>
  seconds % every < lasts;

/** Which frame of its strip it shows now. */
function foxFrame(visit: FoxVisit, seconds: number): number {
  if (visit.lift > 0) return FOX_FRAMES.run[0];
  if (visit.pause) {
    if (visit.pause.kind === 'sit') return FOX_FRAMES.sit[during(seconds, FLICK) ? 1 : 0];
    const nosing = visit.pause.kind === 'sniff' && !during(seconds, LOOK_UP);
    return nosing ? FOX_FRAMES.sniff : FOX_FRAMES.stand;
  }
  const frames = visit.bolting ? FOX_FRAMES.run : FOX_FRAMES.trot;
  const step = Math.floor(visit.stridePx / (visit.bolting ? RUN_FRAME_PX : TROT_FRAME_PX));
  return frames[step % frames.length] ?? FOX_FRAMES.stand;
}

interface FoxSpriteProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The shy fox, on the nights it crosses the village (`core/systems/fox.ts`), its eyes shining. */
export function FoxSprite({ state, atlas, lighting }: FoxSpriteProps): JSX.Element {
  const frame = atlas.frame(foxKey('side'));
  const bodies = useMemo(
    () => ({
      side: createSpriteGeometry(atlas.frame(foxKey('side'))),
      front: createSpriteGeometry(atlas.frame(foxKey('front'))),
      back: createSpriteGeometry(atlas.frame(foxKey('back'))),
    }),
    [atlas],
  );
  const eyes = useMemo(
    () => ({
      side: createSpriteGeometry(atlas.frame(foxEyesKey('side'))),
      front: createSpriteGeometry(atlas.frame(foxEyesKey('front'))),
    }),
    [atlas],
  );
  const shadow = useMemo(() => createSpriteGeometry(atlas.frame(SHADOW_KEYS.small)), [atlas]);
  const coatLight = useMemo(
    (): LightingUniforms => ({ uTint: { value: new Color() }, uLightsOn: lighting.uLightsOn }),
    [lighting],
  );
  const material = useMemo(
    () => createSpriteMaterial(atlas.texture, coatLight),
    [atlas, coatLight],
  );
  const eyeMaterial = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => Object.values(bodies).forEach((g) => g.dispose()), [bodies]);
  useEffect(() => () => Object.values(eyes).forEach((g) => g.dispose()), [eyes]);
  useEffect(() => () => shadow.dispose(), [shadow]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => eyeMaterial.dispose(), [eyeMaterial]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  const bodyRef = useRef<Mesh>(null);
  const eyesRef = useRef<Mesh>(null);
  const shadowRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const body = bodyRef.current;
    const eyeMesh = eyesRef.current;
    const shade = shadowRef.current;
    if (!body || !eyeMesh || !shade) return;
    const { visit } = state.fox;
    body.visible = visit !== null;
    shade.visible = visit !== null;
    eyeMesh.visible = false;
    if (!visit) return;
    coatLight.uTint.value.copy(lighting.uTint.value).lerp(WARM, COAT_GLOW);
    const t = state.interpolation;
    const x = Math.round(visit.previousX + (visit.x - visit.previousX) * t);
    const footY = Math.round(visit.previousY + (visit.y - visit.previousY) * t);
    // (Only the body leaves the ground: depth and the shadow stay with it.)
    const lift = visit.previousLift + (visit.lift - visit.previousLift) * t;
    const view = viewOf(visit);
    const shown = foxFrame(visit, clock.elapsedTime);
    if (body.geometry !== bodies[view]) body.geometry = bodies[view];
    setAnimationFrame(material, shown);
    const y =
      worldYFromMapPx(footY + FOOT_INSET_PX - Math.round(lift * LEAP_HEIGHT_PX)) + frame.height / 2;
    const z = standingSpriteZ(footY);
    const mirror = visit.facing === 'right' ? -1 : 1;
    body.scale.x = mirror;
    // (An odd number of pixels wide: the half pixel keeps it on the grid.)
    body.position.set(x + 0.5, y, z);
    shade.position.set(x + 1, worldYFromMapPx(footY), SHADOW_Z);
    if (view === 'back' || lighting.uLightsOn.value < EYES_FROM_DARK) return;
    eyeMesh.visible = true;
    if (eyeMesh.geometry !== eyes[view]) eyeMesh.geometry = eyes[view];
    setAnimationFrame(eyeMaterial, shown);
    eyeMesh.scale.x = mirror;
    eyeMesh.position.set(x + 0.5, y, z + IN_FRONT);
  });

  return (
    <group>
      <mesh ref={shadowRef} geometry={shadow} material={shadowMaterial} visible={false} />
      <mesh ref={bodyRef} geometry={bodies.side} material={material} visible={false} />
      <mesh ref={eyesRef} geometry={eyes.side} material={eyeMaterial} visible={false} />
    </group>
  );
}
