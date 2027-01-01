import { beforeEach, describe, expect, it } from 'vitest';
import { releaseKey, pressKey } from '@/shared/engine/input';
import { ISLAND_CONFIG } from '../config';
import { SPEAKER_NAMES } from '../content/speakers';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { loadBakedIsland } from '../world/bakedIsland';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
let game: GameState;

/** Stand below this tile, look up at it and press Space. */
function checkFromBelow(at: { readonly x: number; readonly y: number }): void {
  Object.assign(game.player, {
    x: (at.x + 0.5) * TILE,
    y: (at.y + 1.5) * TILE,
    facing: 'up',
  });
  stepGame(game, STEP, ISLAND_CONFIG);
  pressKey(game.input, ISLAND_KEY_BINDINGS, 'Space');
  releaseKey(game.input, ISLAND_KEY_BINDINGS, 'Space');
  stepGame(game, STEP, ISLAND_CONFIG);
}

describe('who a message comes from', () => {
  beforeEach(() => {
    game = createGameState(loadBakedIsland(), ISLAND_CONFIG, 1);
  });

  it('is the villager you talk to, who has a name', () => {
    const [villager] = game.villagers;
    if (!villager) throw new Error('nobody lives here');
    // (Standing still on the open way in front of your own door.)
    const { x, y } = game.player;
    Object.assign(villager, { x, y, previousX: x, previousY: y, restTime: 60, route: [] });
    checkFromBelow({ x: Math.floor(x / TILE), y: Math.floor(y / TILE) });
    expect(game.dialog?.from).toEqual({ kind: 'villager', villager });
    expect(SPEAKER_NAMES[villager.role]).toMatch(/^[A-Z]/);
  });

  it('is the board of a signpost', () => {
    const sign = game.world.objects.find((object) => object.kind === 'sign');
    if (!sign) throw new Error('no signpost');
    checkFromBelow(sign);
    expect(game.dialog?.from).toEqual({ kind: 'sign' });
  });

  it('is nobody for a thing you look at', () => {
    const mailbox = game.world.objects.find((object) => object.kind === 'mailbox');
    if (!mailbox) throw new Error('no mailbox');
    checkFromBelow(mailbox);
    expect(game.dialog).not.toBeNull();
    expect(game.dialog?.from).toBeUndefined();
  });
});
