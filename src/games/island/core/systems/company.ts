// Sitting together: when you sit down beside a villager who is sitting too (on a bench,
// round the campfire, in the hot spring), after a little while they say something quiet,
// and again now and then while you both stay. Pure: the step decides when; the lines are
// in content/cottage.ts.
import type { IslandConfig } from '../config';
import { SITTING_TOGETHER, type SeatPlace } from '../content/cottage';
import type { Player } from '../entities/player';
import type { Villager } from '../entities/villager';

type CompanySettings = IslandConfig['company'];

export interface Company {
  /** Who you are sitting beside (null: nobody). */
  villagerId: number | null;
  /** How long you have sat together, and how many times they have spoken. */
  seconds: number;
  said: number;
}

export function createCompany(): Company {
  return { villagerId: null, seconds: 0, said: 0 };
}

function reset(company: Company, villagerId: number | null): void {
  company.villagerId = villagerId;
  company.seconds = 0;
  company.said = 0;
}

/** The sitting villager nearest you, if close enough to be beside you. */
function beside(
  player: Player,
  villagers: readonly Villager[],
  settings: CompanySettings,
  tileSizePx: number,
): Villager | null {
  let best: Villager | null = null;
  let bestDistance = settings.nearTiles * tileSizePx;
  for (const v of villagers) {
    if (v.hidden || !v.sitting || v.talking) continue;
    const distance = Math.hypot(v.x - player.x, v.y - player.y);
    if (distance <= bestDistance) {
      best = v;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * One step of sitting together. Returns the villager who speaks now (if any): the first time a
 * little after you sit down, then every so often.
 */
export function updateCompany(
  company: Company,
  player: Player,
  villagers: readonly Villager[],
  stepSeconds: number,
  settings: CompanySettings,
  tileSizePx: number,
): Villager | null {
  const sitting = player.sitting !== null && !player.sitting.climb;
  const mate = sitting ? beside(player, villagers, settings, tileSizePx) : null;
  if (!mate) {
    reset(company, null);
    return null;
  }
  if (mate.id !== company.villagerId) reset(company, mate.id);
  company.seconds += stepSeconds;
  const due = settings.firstAfterSeconds + company.said * settings.everySeconds;
  if (company.seconds < due) return null;
  company.said += 1;
  return mate;
}

/** Where a villager sits: on a bench, round the campfire, in the hot spring, at the tea house, the inn, a picnic or the harvest table, or out for the day. */
export function seatPlace(villager: Villager): SeatPlace {
  const seat = villager.errand?.bench?.kind ?? '';
  if (villager.activity === 'picnic') return 'picnic';
  if (villager.activity === 'harvest') return 'harvest';
  if (villager.activity === 'paint') return 'easel';
  if (villager.activity === 'beach') return 'towel';
  if (villager.activity === 'herd') return 'sheep';
  if (villager.activity === 'inn') return 'inn';
  if (villager.sitting?.soaking || seat === 'hot_spring') return 'spring';
  if (seat.startsWith('log_') || seat.startsWith('stump_seat')) return 'campfire';
  if (seat.startsWith('tea_stool')) return 'tea';
  return 'bench';
}

/** What they say this time (the lines take turns, a little different for each villager). */
export function companyLine(
  villager: Villager,
  said: number,
  night: boolean,
  /** In a room that says so (otherwise: by what they sit on). */
  place: SeatPlace = seatPlace(villager),
): string {
  const lines = SITTING_TOGETHER[place][night ? 'night' : 'day'];
  return lines[(villager.id + said) % lines.length] ?? '';
}
