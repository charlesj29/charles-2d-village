import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { createGameState, setStick, stepGame } from '../game/gameState';
import { stickIntent } from './stick';
import { makeTestWorld, TEST_TILE } from './testWorld';

const settings = ISLAND_CONFIG.touch;

describe('the floating joystick', () => {
  it('does nothing inside the dead zone', () => {
    expect(stickIntent(settings.deadZonePx - 1, 0, settings)).toBeNull();
  });

  it('walks the eight ways, running further out', () => {
    const near = settings.deadZonePx + 5;
    expect(stickIntent(near, 0, settings)).toMatchObject({ dx: 1, dy: 0, run: false });
    expect(stickIntent(0, -near, settings)).toMatchObject({ dx: 0, dy: -1, facing: 'up' });
    expect(stickIntent(near, near, settings)).toMatchObject({ dx: 1, dy: 1 });
    expect(stickIntent(-settings.reachPx, 0, settings)).toMatchObject({ dx: -1, run: true });
  });

  it('on a diagonal shows the side view (left or right)', () => {
    const d = settings.deadZonePx + 5;
    expect(stickIntent(d, d, settings)?.facing).toBe('right');
    expect(stickIntent(-d, -d, settings)?.facing).toBe('left');
    expect(stickIntent(d, -d, settings)?.facing).toBe('right');
    expect(stickIntent(0, -d, settings)?.facing).toBe('up');
  });

  it('a thumb wobbling near the line between two ways keeps the way it has', () => {
    const r = settings.deadZonePx + 20;
    const at = (degrees: number): [number, number] => [
      Math.cos((degrees * Math.PI) / 180) * r,
      Math.sin((degrees * Math.PI) / 180) * r,
    ];
    // Down-right (45°) is held while wobbling just past the line to straight down (67.5°)...
    const diagonal = stickIntent(...at(45), settings);
    expect(stickIntent(...at(70), settings, diagonal)).toMatchObject({ dx: 1, dy: 1 });
    expect(stickIntent(...at(64), settings, diagonal)).toMatchObject({ dx: 1, dy: 1 });
    // ...and gives way once clearly past it.
    expect(stickIntent(...at(82), settings, diagonal)).toMatchObject({ dx: 0, dy: 1 });
  });

  it('moves the player (diagonally too), takes over from a walk to a tap, and stands them up', () => {
    const world = makeTestWorld(
      Array.from({ length: 8 }, () => ',,,,,,,,'),
      [{ kind: 'bench', x: 5, y: 2 }],
    );
    const state = createGameState(world, ISLAND_CONFIG);
    Object.assign(state.player, { x: 2.5 * TEST_TILE, y: 2.5 * TEST_TILE });
    const start = { x: state.player.x, y: state.player.y };
    setStick(state, stickIntent(30, 30, settings));
    for (let i = 0; i < 20; i++) stepGame(state, 1 / 60, ISLAND_CONFIG);
    expect(state.player.x).toBeGreaterThan(start.x);
    expect(state.player.y).toBeGreaterThan(start.y);
    setStick(state, null);
    state.player.sitting = { standX: state.player.x, standY: state.player.y, soaking: false };
    setStick(state, stickIntent(30, 0, settings));
    stepGame(state, 1 / 60, ISLAND_CONFIG);
    expect(state.player.sitting).toBeNull();
  });
});
