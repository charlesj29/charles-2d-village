import { describe, expect, it } from 'vitest';
import { Presses } from './presses';

const REACH = 40;
const at = (x: number, y: number): { x: number; y: number } => ({ x, y });

describe('the fingers on the screen', () => {
  it('a press that hardly moves is a tap, a drag is the joystick', () => {
    const presses = new Presses();
    presses.start(1, at(100, 100), true);
    expect(presses.move(1, at(105, 104), REACH)).toBe(false);
    expect(presses.end(1, at(105, 104))).toEqual({ tap: true, steering: false });
    presses.start(2, at(100, 100), true);
    expect(presses.move(2, at(130, 100), REACH)).toBe(true);
    expect(presses.stick?.at).toEqual(at(130, 100));
    expect(presses.end(2, at(130, 100))).toEqual({ tap: false, steering: false });
    expect(presses.stick).toBeNull();
  });

  it('a finger resting on the screen neither blocks the joystick nor taps when it leaves', () => {
    const presses = new Presses();
    presses.start(1, at(300, 300), true);
    presses.start(2, at(100, 500), true);
    presses.move(2, at(100, 460), REACH);
    expect(presses.stick?.at).toEqual(at(100, 460));
    expect(presses.end(1, at(300, 300))).toEqual({ tap: false, steering: true });
    expect(presses.stick).not.toBeNull();
  });

  it('a tap by the other thumb is a tap, with the first still on the joystick', () => {
    const presses = new Presses();
    presses.start(1, at(100, 500), true);
    presses.move(1, at(100, 460), REACH);
    presses.start(2, at(300, 300), true);
    expect(presses.end(2, at(302, 300))).toEqual({ tap: true, steering: true });
  });

  it('pulls the ring along, so turning round takes no longer after a long drag', () => {
    const presses = new Presses();
    presses.start(1, at(100, 400), true);
    for (let x = 110; x <= 300; x += 10) presses.move(1, at(x, 400), REACH);
    expect(presses.stick?.from).toEqual(at(300 - REACH, 400));
    presses.move(1, at(240, 400), REACH);
    const { from, at: thumb } = presses.stick ?? { from: at(0, 0), at: at(0, 0) };
    expect(thumb.x).toBeLessThan(from.x);
  });

  it('a mouse clicks, and never brings the joystick up', () => {
    const presses = new Presses();
    presses.start(1, at(100, 100), false);
    expect(presses.move(1, at(200, 100), REACH)).toBe(false);
    expect(presses.stick).toBeNull();
    expect(presses.end(1, at(200, 100))?.tap).toBe(false);
  });
});
