// The shy fox. On some dry nights, once the village has gone to bed, it slips out from behind a
// tree, trots in over the fence, stops for a sniff or a sit-down here and there, and slips away
// behind another tree. How it goes about it is in `shyVisitor.ts`, shared with the deer and the hedgehog. Pure.
import type { VisitorHabits } from './shyVisitor';

export const FOX_HABITS: VisitorHabits = {
  salt: 0xf0c5,
  pauses: ['sniff', 'sniff', 'sit', 'look'],
};
