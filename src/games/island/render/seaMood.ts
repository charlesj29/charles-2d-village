// How the sea looks just now: the sun on it (white by day, gold when it's low), the winter's cold in
// its colours, how choppy the rain makes it, and its glow on some summer nights. Pure.
import type { IslandConfig } from '../core/config';
import { glowingSeaAmount } from '../core/systems/glowingSea';
import type { Season } from '../core/systems/seasons';

export interface SeaMood {
  /** 0..1: how much the sun glints on the waves, and how golden it is. */
  readonly sun: number;
  readonly gold: number;
  /** 0..1: how wintry its colours are. */
  readonly winter: number;
  /** 0..1: how choppy it is (more, longer crests in the rain). */
  readonly chop: number;
  /** 0..1: how brightly the waves glow. */
  readonly glow: number;
  /** The waves roll at this share of their speed. */
  readonly pace: number;
}

export interface SeaFacts {
  readonly day: number;
  /** The time of day the scene shows. */
  readonly time: number;
  readonly seasonStart: Season;
  readonly winter: number;
  /** How hard it rains or snows (0..1). */
  readonly rain: number;
  readonly reduceMotion: boolean;
}

/** Clouds hide the sun: above this much rain nothing glints. */
const CLOUDED_OVER = 0.2;
/** The sun comes onto the water, turns from gold to white and back, over this share of the day. */
const SUN_FADE = 0.015;

/** 1 between two times of day, easing in after the first and out before the second; 0 outside. */
function during(time: number, from: number, to: number): number {
  return Math.min(1, Math.max(0, Math.min(time - from, to - time) / SUN_FADE));
}

export function seaMood(facts: SeaFacts, config: IslandConfig): SeaMood {
  const { dawn, dusk } = config.waterLights;
  return {
    sun: during(facts.time, dawn[0], dusk[1]) * Math.max(0, 1 - facts.rain / CLOUDED_OVER),
    gold: 1 - during(facts.time, dawn[1], dusk[0]),
    winter: facts.winter,
    chop: Math.min(1, Math.max(0, facts.rain)),
    glow: glowingSeaAmount(facts.day, facts.time, facts.seasonStart, config),
    pace: facts.reduceMotion ? config.render.sea.calmPace : 1,
  };
}
