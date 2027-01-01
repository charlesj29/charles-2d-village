import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import { Color, type BufferGeometry, type Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { deerKey } from '../assets/paintDeer';
import { hedgehogKey } from '../assets/paintHedgehog';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { SQUIRREL_CLIMB_KEY, squirrelKey } from '../assets/paintSquirrel';
import type { GameState } from '../core/game/gameState';
import type { ShyVisitor, Visit } from '../core/systems/shyVisitor';
import type { Squirrel } from '../core/systems/squirrels';
import {
  deerFrame,
  hedgehogFrame,
  squirrelClimbFrame,
  squirrelFrame,
  viewFor,
  type AnimalView,
} from './forestAnimalFrames';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The feet are this far above the sprite's bottom edge. */
const FOOT_INSET_PX = 1;
/**
 * The night's blue would turn a brown hedgehog grey, and it is only ever out after dark: its coat catches this
 * much of a warm light (0..1) on top, as the fox's does.
 */
const HEDGEHOG_GLOW = 0.36;
const WARM = new Color(1, 0.94, 0.84);
/** How high the deer goes over a fence (px). */
const LEAP_HEIGHT_PX = 14;
/** On a trunk a squirrel is just in front of the tree. */
const IN_FRONT = 0.005;
/** (An odd number of pixels wide: the half pixel keeps them on the grid.) */
const HALF_PX = 0.5;

interface AnimalProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

type ShadowKey = (typeof SHADOW_KEYS)[keyof typeof SHADOW_KEYS];

/** One animal's pictures (each of its `keys`) and its shadow, disposed of with it. */
function useAnimal<K extends string>(
  { atlas, lighting }: AnimalProps,
  keys: Readonly<Record<K, string>>,
  shadowKey: ShadowKey,
): {
  readonly bodies: Readonly<Record<K, BufferGeometry>>;
  readonly material: ReturnType<typeof createSpriteMaterial>;
  readonly shadow: BufferGeometry;
  readonly shadowMaterial: ReturnType<typeof createShadowMaterial>;
} {
  const bodies = useMemo(() => {
    const made = {} as Record<K, BufferGeometry>;
    for (const name of Object.keys(keys) as K[]) {
      made[name] = createSpriteGeometry(atlas.frame(keys[name]));
    }
    return made;
  }, [atlas, keys]);
  const shadow = useMemo(() => createSpriteGeometry(atlas.frame(shadowKey)), [atlas, shadowKey]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(
    () => () => Object.values<BufferGeometry>(bodies).forEach((g) => g.dispose()),
    [bodies],
  );
  useEffect(() => () => shadow.dispose(), [shadow]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  return { bodies, material, shadow, shadowMaterial };
}

const viewsOf = (key: (view: AnimalView) => string): Readonly<Record<AnimalView, string>> => ({
  side: key('side'),
  front: key('front'),
  back: key('back'),
});
const DEER_KEYS = viewsOf(deerKey);
const HEDGEHOG_KEYS = viewsOf(hedgehogKey);
const SQUIRREL_KEYS = { ...viewsOf(squirrelKey), climb: SQUIRREL_CLIMB_KEY } as const;

interface VisitorSpriteProps extends AnimalProps {
  readonly who: ShyVisitor;
  readonly keys: Readonly<Record<AnimalView, string>>;
  readonly shadowKey: ShadowKey;
  readonly frameOf: (visit: Visit, seconds: number) => number;
  /** How much warm light its coat catches (0..1). */
  readonly glow?: number;
}

/** The deer or the hedgehog, while it is out. */
function VisitorSprite(props: VisitorSpriteProps): JSX.Element {
  const { state, atlas, lighting, who, keys, shadowKey, frameOf, glow = 0 } = props;
  const coatLight = useMemo(
    (): LightingUniforms => ({ ...lighting, uTint: { value: new Color() } }),
    [lighting],
  );
  const animal = useAnimal({ state, atlas, lighting: coatLight }, keys, shadowKey);
  const { bodies, material, shadow, shadowMaterial } = animal;
  const { height } = atlas.frame(keys.side);
  const bodyRef = useRef<Mesh>(null);
  const shadowRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const body = bodyRef.current;
    const shade = shadowRef.current;
    if (!body || !shade) return;
    const { visit } = who;
    body.visible = visit !== null;
    shade.visible = visit !== null;
    if (!visit) return;
    coatLight.uTint.value.copy(lighting.uTint.value).lerp(WARM, glow);
    const t = state.interpolation;
    const x = Math.round(visit.previousX + (visit.x - visit.previousX) * t);
    const footY = Math.round(visit.previousY + (visit.y - visit.previousY) * t);
    const lift = visit.previousLift + (visit.lift - visit.previousLift) * t;
    body.geometry = bodies[viewFor(visit.facing)];
    setAnimationFrame(material, frameOf(visit, clock.elapsedTime));
    body.scale.x = visit.facing === 'right' ? -1 : 1;
    const bottom = footY + FOOT_INSET_PX - Math.round(lift * LEAP_HEIGHT_PX);
    body.position.set(x + HALF_PX, worldYFromMapPx(bottom) + height / 2, standingSpriteZ(footY));
    shade.position.set(x + 1, worldYFromMapPx(footY), SHADOW_Z);
  });

  return (
    <group>
      <mesh ref={shadowRef} geometry={shadow} material={shadowMaterial} visible={false} />
      <mesh ref={bodyRef} geometry={bodies.side} material={material} visible={false} />
    </group>
  );
}

/** A squirrel: on the ground, on a trunk, or out of sight among the leaves. */
function SquirrelSprite(props: AnimalProps & { readonly squirrel: Squirrel }): JSX.Element {
  const { state, atlas, squirrel } = props;
  const { bodies, material, shadow, shadowMaterial } = useAnimal(
    props,
    SQUIRREL_KEYS,
    SHADOW_KEYS.tiny,
  );
  const { height } = atlas.frame(SQUIRREL_KEYS.side);
  const { height: climbHeight } = atlas.frame(SQUIRREL_KEYS.climb);
  const bodyRef = useRef<Mesh>(null);
  const shadowRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const body = bodyRef.current;
    const shade = shadowRef.current;
    if (!body || !shade) return;
    const onGround = squirrel.mode === 'ground';
    body.visible = squirrel.mode !== 'leaves';
    shade.visible = onGround;
    if (!body.visible) return;
    const t = state.interpolation;
    if (!onGround) {
      const { tree, previousClimbPx } = squirrel;
      const climbPx = Math.round(previousClimbPx + (squirrel.climbPx - previousClimbPx) * t);
      body.geometry = bodies.climb;
      setAnimationFrame(material, squirrelClimbFrame(squirrel, climbPx));
      body.scale.x = 1;
      body.position.set(
        tree.x + HALF_PX,
        worldYFromMapPx(tree.y - climbPx) + climbHeight / 2,
        standingSpriteZ(tree.y) + IN_FRONT,
      );
      return;
    }
    const x = Math.round(squirrel.previousX + (squirrel.x - squirrel.previousX) * t);
    const footY = Math.round(squirrel.previousY + (squirrel.y - squirrel.previousY) * t);
    body.geometry = bodies[viewFor(squirrel.facing)];
    setAnimationFrame(material, squirrelFrame(squirrel, clock.elapsedTime));
    body.scale.x = squirrel.facing === 'right' ? -1 : 1;
    body.position.set(
      x + HALF_PX,
      worldYFromMapPx(footY + FOOT_INSET_PX) + height / 2,
      standingSpriteZ(footY),
    );
    shade.position.set(x + 1, worldYFromMapPx(footY), SHADOW_Z);
  });

  return (
    <group>
      <mesh ref={shadowRef} geometry={shadow} material={shadowMaterial} visible={false} />
      <mesh ref={bodyRef} geometry={bodies.side} material={material} visible={false} />
    </group>
  );
}

/** The animals of the woods (`core/game/forestLife.ts`): the shy deer, the hedgehog and the squirrels. */
export function ForestAnimals(props: AnimalProps): JSX.Element {
  const { deer, hedgehog, squirrels } = props.state.forestLife;
  return (
    <group>
      <VisitorSprite
        {...props}
        who={deer}
        keys={DEER_KEYS}
        shadowKey={SHADOW_KEYS.medium}
        frameOf={deerFrame}
      />
      <VisitorSprite
        {...props}
        who={hedgehog}
        keys={HEDGEHOG_KEYS}
        shadowKey={SHADOW_KEYS.small}
        frameOf={hedgehogFrame}
        glow={HEDGEHOG_GLOW}
      />
      {squirrels.all.map((squirrel) => (
        <SquirrelSprite key={squirrel.id} {...props} squirrel={squirrel} />
      ))}
    </group>
  );
}
