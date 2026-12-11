// Remembering the accessibility choices in the browser (see AccessibilityMenu).
import { TEXT_SIZES, type TextSize } from '../state';

export const ACCESSIBILITY_KEY = 'island.accessibility';

export interface AccessibilitySettings {
  readonly reduceMotion: boolean;
  readonly textSize: TextSize;
}

/**
 * The choices as stored, anything missing or broken filled in: reduce motion as the device asks
 * (`prefers-reduced-motion`), normal text.
 */
export function parseSettings(
  stored: unknown,
  deviceReducesMotion: boolean,
): AccessibilitySettings {
  const record = typeof stored === 'object' && stored !== null ? stored : {};
  const motion = 'reduceMotion' in record ? record.reduceMotion : undefined;
  const size = 'textSize' in record ? record.textSize : undefined;
  return {
    reduceMotion: typeof motion === 'boolean' ? motion : deviceReducesMotion,
    textSize: TEXT_SIZES.find((s) => s === size) ?? 'normal',
  };
}

export function readSettings(): AccessibilitySettings {
  let stored: unknown = null;
  try {
    const text = window.localStorage.getItem(ACCESSIBILITY_KEY);
    stored = text === null ? null : (JSON.parse(text) as unknown);
  } catch {
    // Blocked or broken: the defaults.
  }
  const device = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return parseSettings(stored, device);
}

export function storeSettings(settings: AccessibilitySettings): void {
  try {
    window.localStorage.setItem(ACCESSIBILITY_KEY, JSON.stringify(settings));
  } catch {
    // Not remembering is fine.
  }
}
