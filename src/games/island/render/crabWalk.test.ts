import { describe, expect, it } from 'vitest';
import { CRAB_ROUND, crabAt } from './crabWalk';

describe('crabAt', () => {
  it('scuttles from one side of its spot to the other, then stops there', () => {
    const start = crabAt(0, 0);
    const end = crabAt(CRAB_ROUND.scuttle + 0.5, 0);
    expect(start.offset).toBe(-end.offset);
    expect(Math.abs(end.offset)).toBeGreaterThan(0);
    expect(crabAt(CRAB_ROUND.scuttle + 1, 0).offset).toBe(end.offset);
  });

  it('comes back the other way next round', () => {
    const first = crabAt(CRAB_ROUND.scuttle + 0.5, 0).offset;
    const second = crabAt(CRAB_ROUND.base + CRAB_ROUND.scuttle + 0.5, 0).offset;
    expect(second).toBe(-first);
  });

  it('moves its legs only while moving, and raises its claws once while stopped', () => {
    const poses = new Set<string>();
    for (let t = 0; t < CRAB_ROUND.scuttle; t += 0.02) poses.add(crabAt(t, 0).pose);
    expect([...poses].sort()).toEqual(['step', 'stride']);
    expect(crabAt(CRAB_ROUND.clawsFrom + 0.1, 0).pose).toBe('claws');
    expect(crabAt(CRAB_ROUND.clawsFrom + CRAB_ROUND.clawsFor + 0.1, 0).pose).toBe('step');
  });

  it('keeps to whole pixels near its spot', () => {
    for (let t = 0; t < 30; t += 0.05) {
      const { offset } = crabAt(t, 1);
      expect(Number.isInteger(offset)).toBe(true);
      expect(Math.abs(offset)).toBeLessThanOrEqual(5);
    }
  });
});
