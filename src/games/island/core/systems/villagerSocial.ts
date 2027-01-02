// Villagers being social. Two villagers who meet while strolling (or gathering
// round the well in the evening) stop and chat a little, facing each other and
// taking turns with a speech bubble. They wave when the player comes near, and
// hum (a note bubble) now and then at their chores. Pure: timers advance by the
// fixed step; randomness comes from the game's rng.
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { Direction, Player } from '../entities/player';
import type { BubbleKind, Villager } from '../entities/villager';

import { CHATTY_CHORES } from './friends';

type SocialSettings = IslandConfig['social'];

/** Activities during which a villager will stop to chat (not in the middle of a chore). */
const SOCIAL_ACTIVITIES = new Set([
  'wander',
  'gather',
  'mingle',
  'owl',
  'tea',
  'visit',
  'trade',
  'browse',
  'call',
  'paint',
  'beach',
  'stroll',
]);
/** Errands in the square that leave room for a word, once they stand there. */
const TALKATIVE_ERRANDS = new Set(['water', 'shop', 'eggRun']);
const sociable = (v: Villager): boolean =>
  SOCIAL_ACTIVITIES.has(v.activity) || (TALKATIVE_ERRANDS.has(v.activity) && v.atErrand);
/** At work, with room for a word over the fence: with whoever comes by, not with each other. */
const overTheFence = (v: Villager): boolean => CHATTY_CHORES.has(v.activity) && v.atErrand;
/** The baker at the stall, with whoever is being served. */
const overTheCounter = (a: Villager, b: Villager): boolean =>
  a.activity === 'bake' && a.atErrand && b.activity === 'shop' && b.atErrand;
const haveAWord = (a: Villager, b: Villager): boolean =>
  (sociable(a) && (sociable(b) || overTheFence(b))) ||
  (sociable(b) && overTheFence(a)) ||
  overTheCounter(a, b) ||
  overTheCounter(b, a);

/**
 * On the way to these there is time to stop for a word (nobody waits for them, no line, no boat; the ducks are a
 * long walk as it is).
 */
const NO_HURRY: ReadonlySet<string> = new Set([
  ...[...CHATTY_CHORES].filter((chore) => chore !== 'ducks'),
  'wander',
  'mingle',
  'call',
  'hay',
  'forest',
  'soak',
  'pastureCheck',
  'stroll',
]);
/** Chores that bring out a hum. */
const HUMMING_CHORES = new Set([
  'bake',
  'sweep',
  'fish',
  'water',
  'read',
  'sort',
  'chop',
  'stack',
  'forage',
]);
/**
 * Gathered (the morning or the evening by the well, the night owl on its bench, over the merchant's counter): they
 * chat across a wider circle.
 */
const GATHERED = new Set(['gather', 'mingle', 'owl', 'tea', 'trade', 'browse', 'paint', 'beach']);
/** What a speaker shows in turn during a chat. */
const CHAT_BUBBLES: readonly BubbleKind[] = ['dots', 'smile', 'dots', 'note'];
/** Over tea, now and then a cup. */
const TEA_BUBBLES: readonly BubbleKind[] = ['dots', 'smile', 'tea', 'dots'];
const bubblesFor = (v: Villager): readonly BubbleKind[] =>
  v.activity === 'tea' ? TEA_BUBBLES : CHAT_BUBBLES;

function facingTowards(from: Player, to: Player): Direction {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

const atEase = (v: Villager): boolean =>
  !v.hidden && !v.talking && v.chat === null && v.chatCooldown <= 0;
const free = (v: Villager): boolean => atEase(v) && v.route.length === 0 && !v.moving;

/** Two who meet on the way, or one passing somebody at work, stop for a word: where there is room to. */
function stopForAWord(
  villagers: readonly Villager[],
  rng: Rng,
  settings: SocialSettings,
  tileSizePx: number,
  canStop: (v: Villager) => boolean,
): void {
  const passing = (v: Villager): boolean =>
    v.route.length > 0 && !v.awaited && NO_HURRY.has(v.activity) && canStop(v);
  // (Not the merchant, who chats over the counter as it is: the boat won't wait.)
  const hasTime = (v: Villager): boolean =>
    overTheFence(v) || (sociable(v) && v.activity !== 'trade');
  for (const a of villagers) {
    if (!atEase(a) || !passing(a)) continue;
    const b = villagers.find(
      (other) =>
        other !== a &&
        atEase(other) &&
        Math.hypot(a.x - other.x, a.y - other.y) <= settings.greetRangeTiles * tileSizePx &&
        (passing(other) || (free(other) && hasTime(other))),
    );
    if (b) startChat(a, b, rng, settings, settings.passingChatSeconds);
  }
}

function say(villager: Villager, kind: BubbleKind, seconds: number): void {
  villager.bubble = { kind, seconds };
}

/** Starts a chat between two villagers: they face each other; the first speaks. */
function startChat(
  a: Villager,
  b: Villager,
  rng: Rng,
  settings: SocialSettings,
  seconds = settings.chatSeconds,
): void {
  a.chat = { partner: b.id, seconds };
  b.chat = { partner: a.id, seconds };
  if (!a.sitting) a.facing = facingTowards(a, b);
  if (!b.sitting) b.facing = facingTowards(b, a);
  say(a, rng.pick(bubblesFor(a)), settings.chatTurnSeconds);
}

/** Two who pass each other say hello without stopping: one waves, the other smiles. */
function greetInPassing(
  villagers: readonly Villager[],
  settings: SocialSettings,
  tileSizePx: number,
): void {
  const ready = villagers.filter(
    (v) => !v.hidden && !v.talking && !v.chat && !v.bubble && v.greetCooldown <= 0,
  );
  for (const [i, a] of ready.entries()) {
    const b = ready
      .slice(i + 1)
      .find(
        (other) =>
          other.greetCooldown <= 0 &&
          (a.moving || other.moving) &&
          Math.hypot(a.x - other.x, a.y - other.y) <= settings.greetRangeTiles * tileSizePx,
      );
    if (!b || a.greetCooldown > 0) continue;
    say(a, 'wave', settings.greetSeconds);
    say(b, 'smile', settings.greetSeconds);
    for (const v of [a, b]) v.greetCooldown = settings.greetCooldownSeconds;
  }
}

/** One fixed step of village social life. */
export function updateSocial(
  villagers: readonly Villager[],
  player: Player | null,
  rng: Rng,
  stepSeconds: number,
  settings: SocialSettings,
  tileSizePx: number,
  /** Whether somebody on their way could stop right here (and not in anybody's). */
  canStop: (v: Villager) => boolean = () => false,
  /** Whether somebody is the player's friend: a heart instead of a wave. */
  isFriend: (v: Villager) => boolean = () => false,
): void {
  for (const v of villagers) {
    v.chatCooldown = Math.max(0, v.chatCooldown - stepSeconds);
    v.waveCooldown = Math.max(0, v.waveCooldown - stepSeconds);
    v.greetCooldown = Math.max(0, v.greetCooldown - stepSeconds);
    if (v.bubble) {
      v.bubble.seconds -= stepSeconds;
      if (v.bubble.seconds <= 0) v.bubble = null;
    }
  }

  // Chats in progress: take turns, then say goodbye and go on.
  for (const v of villagers) {
    if (!v.chat) continue;
    v.chat.seconds -= stepSeconds;
    const partner = villagers.find((other) => other.id === v.chat?.partner);
    // (Stopped on the way: their last steps done, they turn to each other.)
    if (partner && v.route.length > 0 && !v.moving) v.facing = facingTowards(v, partner);
    if (v.chat.seconds <= 0 || !partner || partner.hidden) {
      v.chat = null;
      v.chatCooldown = settings.chatCooldownSeconds;
      continue;
    }
    // The turn passes when the speaker's bubble runs out (the lower id hands it over).
    if (!v.chat.aloud && !v.bubble && !partner.bubble && v.id < partner.id) {
      const nextSpeaker = rng.chance(0.5) ? v : partner;
      say(nextSpeaker, rng.pick(bubblesFor(nextSpeaker)), settings.chatTurnSeconds);
    }
  }

  // New chats: two free, strolling villagers close to each other.
  for (let i = 0; i < villagers.length; i++) {
    const a = villagers[i];
    if (!a || !free(a)) continue;
    for (let j = i + 1; j < villagers.length; j++) {
      const b = villagers[j];
      if (!b || !free(b) || !haveAWord(a, b)) continue;
      const gathered = GATHERED.has(a.activity) && GATHERED.has(b.activity);
      const acrossTheWay = gathered || overTheCounter(a, b) || overTheCounter(b, a);
      const range =
        (acrossTheWay ? settings.gatherChatRangeTiles : settings.chatRangeTiles) * tileSizePx;
      if (Math.hypot(a.x - b.x, a.y - b.y) > range) continue;
      startChat(a, b, rng, settings);
      break;
    }
  }

  stopForAWord(villagers, rng, settings, tileSizePx, canStop);
  greetInPassing(villagers, settings, tileSizePx);

  for (const v of villagers) {
    if (v.hidden || v.talking || v.chat) continue;
    // A wave when the player comes near.
    if (
      player &&
      v.waveCooldown <= 0 &&
      Math.hypot(player.x - v.x, player.y - v.y) <= settings.waveRangeTiles * tileSizePx
    ) {
      if (!v.sitting && !v.moving) v.facing = facingTowards(v, player);
      say(v, isFriend(v) ? 'heart' : 'wave', settings.waveSeconds);
      v.waveCooldown = settings.waveCooldownSeconds;
      continue;
    }
    // A hum now and then at a chore.
    if (v.atErrand && HUMMING_CHORES.has(v.activity)) {
      v.humIn -= stepSeconds;
      if (v.humIn <= 0 && !v.bubble) {
        // A fisher now and then shows off a catch instead.
        const caught = v.activity === 'fish' && rng.chance(settings.catchShare);
        say(v, caught ? 'fish' : 'note', settings.humSeconds);
        v.humIn = rng.range(settings.humMinSeconds, settings.humMaxSeconds);
      }
    }
  }
}
