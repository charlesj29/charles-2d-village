import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { createGameState, setStick, stepGame } from '../game/gameState';
import { stickIntent } from './stick';
import { makeTestWorld, TEST_TILE } from './testWorld';

const settings = ISLAND_CONFIG.touch;

describe('the floating joystick', () => {
  it('does nothing inside the dead zone', () => {
    expect(stickIntent(settings.deadZonePx - 1, 0, 'down', settings)).toBeNull();
  });

  it('walks the eight ways, running further out', () => {
    const near = settings.deadZonePx + 5;
    expect(stickIntent(near, 0, 'down', settings)).toMatchObject({ dx: 1, dy: 0, run: false });
    expect(stickIntent(0, -near, 'down', settings)).toMatchObject({ dx: 0, dy: -1, facing: 'up' });
    expect(stickIntent(near, near, 'down', settings)).toMatchObject({ dx: 1, dy: 1 });
    expect(stickIntent(-settings.runPx, 0, 'down', settings)).toMatchObject({ dx: -1, run: true });
  });

  it('on a diagonal keeps facing the way it faces (if that is one of the two)', () => {
    const d = settings.deadZonePx + 5;
    expect(stickIntent(d, d, 'down', settings)?.facing).toBe('down');
    expect(stickIntent(d, d, 'right', settings)?.facing).toBe('right');
    expect(stickIntent(d, d, 'up', settings)?.facing).toBe('right');
  });

  it('moves the player (diagonally too), takes over from a walk to a tap, and stands them up', () => {
    const world = makeTestWorld(
      Array.from({ length: 8 }, () => ',,,,,,,,'),
      [{ kind: 'bench', x: 5, y: 2 }],
    );
    const state = createGameState(world, ISLAND_CONFIG);
    Object.assign(state.player, { x: 2.5 * TEST_TILE, y: 2.5 * TEST_TILE });
    const start = { x: state.player.x, y: state.player.y };
    setStick(state, stickIntent(30, 30, 'down', settings));
    for (let i = 0; i < 20; i++) stepGame(state, 1 / 60, ISLAND_CONFIG);
    expect(state.player.x).toBeGreaterThan(start.x);
    expect(state.player.y).toBeGreaterThan(start.y);
    setStick(state, null);
    state.player.sitting = { standX: state.player.x, standY: state.player.y, soaking: false };
    setStick(state, stickIntent(30, 0, 'down', settings));
    stepGame(state, 1 / 60, ISLAND_CONFIG);
    expect(state.player.sitting).toBeNull();
  });
});
