import { describe, expect, it } from 'vitest';
import { PLAYER_FRAMES } from '../core/systems/animation';
import { VILLAGER_CHARACTERS, VILLAGER_RAINCOATS } from './villagerParts';

describe('the villagers', () => {
  it('every one blinks, front and side, wherever their eyes sit (Old Tom’s cap sits low)', () => {
    for (const { name, maps } of [...VILLAGER_CHARACTERS, ...VILLAGER_RAINCOATS.values()]) {
      for (const facing of ['down', 'right'] as const) {
        const strip = maps[facing];
        expect(strip[PLAYER_FRAMES.blink], `${name} ${facing}`).not.toEqual(
          strip[PLAYER_FRAMES.stand],
        );
      }
    }
  });
});
