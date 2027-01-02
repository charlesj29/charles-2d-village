import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import {
  UMBRELLA_VIEWS,
  umbrellaKey,
  type UmbrellaColour,
  type UmbrellaView,
} from '../assets/paintUmbrella';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import { NEIGHBOUR_LOOKS, VISITOR_LOOK, type Villager } from '../core/entities/villager';
import { snowingSeason, type GameState } from '../core/game/gameState';
import { carriesUmbrella } from '../core/systems/umbrella';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry, setSpriteGeometryFrame } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ } from './worldSpace';

/** Each their own umbrella, by look (the keeper, the night owl, the baker; the visitor's plum; the neighbours'). */
const COLOUR_BY_LOOK: Readonly<Record<number, UmbrellaColour>> = {
  0: 'red',
  1: 'blue',
  2: 'yellow',
  [VISITOR_LOOK]: 'plum',
  [NEIGHBOUR_LOOKS.mother]: 'coral',
  [NEIGHBOUR_LOOKS.father]: 'brown',
  [NEIGHBOUR_LOOKS.grandmother]: 'lilac',
  [NEIGHBOUR_LOOKS.gardener]: 'green',
  [NEIGHBOUR_LOOKS.teaHost]: 'cream',
};
/** The umbrella's top-left from the middle of the feet (map px), by the way they face. */
const PLACED: Readonly<Record<Villager['facing'], { view: UmbrellaView; left: number }>> = {
  down: { view: 'front', left: -8 },
  up: { view: 'back', left: -8 },
  right: { view: 'side', left: -7 },
  // (The side view mirrored.)
  left: { view: 'side', left: -9 },
};
/** Its top this far above the middle of the feet: the hem just over the hat, the hook at the hand. */
const TOP_ABOVE_PX = 24;
/** Held up over them, in front of the head. */
const IN_FRONT = 0.003;

interface UmbrellaOfProps {
  readonly state: GameState;
  readonly villager: Villager;
  readonly colour: UmbrellaColour;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

function UmbrellaOf({ state, villager, colour, atlas, lighting }: UmbrellaOfProps): JSX.Element {
  const frames = useMemo(
    () => new Map(UMBRELLA_VIEWS.map((view) => [view, atlas.frame(umbrellaKey(colour, view))])),
    [atlas, colour],
  );
  const first = atlas.frame(umbrellaKey(colour, 'front'));
  const geometry = useMemo(() => createSpriteGeometry(first), [first]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);
  const shownView = useRef<UmbrellaView>('front');

  useFrame(() => {
    const umbrella = mesh.current;
    if (!umbrella) return;
    const raining = state.weather.intensity >= ISLAND_CONFIG.rainyDay.shelterAt;
    const up = carriesUmbrella(villager, raining, snowingSeason(state, ISLAND_CONFIG));
    umbrella.visible = up;
    if (!up) return;
    const { view, left } = PLACED[villager.facing];
    const frame = frames.get(view) ?? first;
    if (shownView.current !== view) {
      setSpriteGeometryFrame(geometry, frame);
      shownView.current = view;
    }
    // Where the villager is drawn (between logic steps), so it keeps over their head.
    const at = state.interpolation;
    const smoothY = villager.previousY + (villager.y - villager.previousY) * at;
    const x = Math.round(villager.previousX + (villager.x - villager.previousX) * at);
    const y = Math.round(smoothY);
    const z = standingSpriteZ(Math.round(playerFootY(smoothY, ISLAND_CONFIG.player))) + IN_FRONT;
    placeTopLeft(umbrella, frame, x + left, y - TOP_ABOVE_PX, z);
    umbrella.scale.x = villager.facing === 'left' ? -1 : 1;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} visible={false} />;
}

interface VillagerUmbrellasProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The villagers' umbrellas, up when they're out in a shower (island only). */
export function VillagerUmbrellas({ state, atlas, lighting }: VillagerUmbrellasProps): JSX.Element {
  return (
    <group>
      {state.villagers.flatMap((villager) => {
        const colour = COLOUR_BY_LOOK[villager.look];
        return colour
          ? [
              <UmbrellaOf
                key={villager.id}
                state={state}
                villager={villager}
                colour={colour}
                atlas={atlas}
                lighting={lighting}
              />,
            ]
          : [];
      })}
    </group>
  );
}
