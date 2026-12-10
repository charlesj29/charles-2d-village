import { describe, expect, it } from 'vitest';
import { createVillager, type VillagerRole } from '../entities/villager';
import { carriesUmbrella } from './umbrella';

const out = (role: VillagerRole, change: Record<string, unknown> = {}) =>
  Object.assign(createVillager(0, 0, { x: 1, y: 1 }, [0], 16, role), change);

describe('umbrellas in the rain', () => {
  it('go up over those out walking in a shower', () => {
    expect(carriesUmbrella(out('keeper', { activity: 'home' }), true, false)).toBe(true);
    expect(
      carriesUmbrella(out('visitor', { activity: 'visit', atErrand: true }), true, false),
    ).toBe(true);
    expect(carriesUmbrella(out('baker', { activity: 'wander' }), true, false)).toBe(true);
  });

  it('not when dry, in the snow, indoors, sitting, or with their hands full', () => {
    expect(carriesUmbrella(out('keeper'), false, false)).toBe(false);
    expect(carriesUmbrella(out('keeper'), true, true)).toBe(false);
    expect(carriesUmbrella(out('keeper', { hidden: true }), true, false)).toBe(false);
    expect(carriesUmbrella(out('keeper', { carrying: true }), true, false)).toBe(false);
    expect(carriesUmbrella(out('owl', { activity: 'soak' }), true, false)).toBe(false);
    expect(carriesUmbrella(out('keeper', { activity: 'sweep', atErrand: true }), true, false)).toBe(
      false,
    );
    // (On the way to the chore, it's up.)
    expect(carriesUmbrella(out('keeper', { activity: 'sweep' }), true, false)).toBe(true);
  });

  it('not for those in oilskins, hoods and rain jackets', () => {
    for (const role of ['rancher', 'postman', 'lumberjack'] as const) {
      expect(carriesUmbrella(out(role, { activity: 'home' }), true, false), role).toBe(false);
    }
  });
});
