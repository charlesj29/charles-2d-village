import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { createSeasonPainter } from './seasonAtlas';

/** How often the season is looked at (seconds): it changes over island days, not frames. */
const CHECK_SECONDS = 0.5;

interface SeasonColoursProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  /** Indoors the shadows keep their painted colour (the winter blue is for snow). */
  readonly indoors: boolean;
}

/** Keeps the atlas in the season's colours (repainting only when the season or its blend moves). */
export function SeasonColours({ state, atlas, indoors }: SeasonColoursProps): null {
  const painter = useMemo(() => createSeasonPainter(atlas), [atlas]);
  const since = useRef(CHECK_SECONDS);
  // Straight away when the map changes (in or out of doors), and back to summer when done.
  useEffect(() => {
    painter.show(seasonOf(state, ISLAND_CONFIG), indoors);
  }, [painter, state, indoors]);
  useEffect(() => () => painter.show({ season: 'summer', next: 'autumn', blend: 0 }), [painter]);

  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < CHECK_SECONDS) return;
    since.current = 0;
    painter.show(seasonOf(state, ISLAND_CONFIG), indoors);
  });
  return null;
}
