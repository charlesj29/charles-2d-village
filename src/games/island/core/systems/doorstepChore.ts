// The keeper's doorstep chore through the year: she sweeps in summer, waters the flowers by her
// door in spring (sweeping instead when the rain does the watering), rakes the leaves in autumn
// and shovels the snow in winter. Raking and shovelling leave a heap beside the door.
import type { Season } from './seasons';

export type DoorstepTool = 'broom' | 'can' | 'rake' | 'shovel';
export type DoorstepHeap = 'leaves' | 'snow';

const TOOLS: Readonly<Record<Season, DoorstepTool>> = {
  spring: 'can',
  summer: 'broom',
  autumn: 'rake',
  winter: 'shovel',
};

const HEAPS: Readonly<Record<Season, DoorstepHeap | null>> = {
  spring: null,
  summer: null,
  autumn: 'leaves',
  winter: 'snow',
};

/** What she has in her hands at the door this season (no watering in the rain). */
export function doorstepTool(season: Season, raining: boolean): DoorstepTool {
  const tool = TOOLS[season];
  return tool === 'can' && raining ? 'broom' : tool;
}

/** The gardener's round of the hedges and beds: watering all summer too. */
export const gardenTool = (season: Season): DoorstepTool =>
  season === 'summer' ? 'can' : TOOLS[season];

/** What her work heaps up beside the door this season, if anything. */
export function doorstepHeap(season: Season): DoorstepHeap | null {
  return HEAPS[season];
}
