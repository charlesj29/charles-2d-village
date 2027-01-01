// A message appears letter by letter: the game keeps count, so that one press shows the whole page and
// only the next turns it. The message box just draws as many letters as are out.
import { lettersIn } from './dialogText';
import type { Dialog } from './interaction';

export interface DialogReveal {
  /** Letters a second; null: a page is there at once (reduced motion; also until the view sets it). */
  perSecond: number | null;
  /** The page being shown, its length, and how much of it is out. */
  dialog: Dialog | null;
  page: number;
  length: number;
  letters: number;
}

export function createReveal(): DialogReveal {
  return { perSecond: null, dialog: null, page: 0, length: 0, letters: 0 };
}

export function stepReveal(reveal: DialogReveal, dialog: Dialog | null, stepSeconds: number): void {
  if (!dialog) {
    reveal.dialog = null;
    return;
  }
  if (reveal.dialog !== dialog || reveal.page !== dialog.page) {
    reveal.dialog = dialog;
    reveal.page = dialog.page;
    reveal.length = lettersIn(dialog.pages[dialog.page] ?? '');
    reveal.letters = 0;
  }
  // (A signpost's words have been on the board all along.)
  if (reveal.perSecond === null || dialog.from?.kind === 'sign') reveal.letters = reveal.length;
  else reveal.letters = Math.min(reveal.length, reveal.letters + reveal.perSecond * stepSeconds);
}

/** How many letters of the open page are out (Infinity: all of them). */
export function lettersOut(reveal: DialogReveal, dialog: Dialog): number {
  if (reveal.perSecond === null) return Infinity;
  // (A page turned just now hasn't started yet.)
  if (reveal.dialog !== dialog || reveal.page !== dialog.page) return 0;
  return reveal.letters >= reveal.length ? Infinity : Math.floor(reveal.letters);
}

export const isPageOut = (reveal: DialogReveal, dialog: Dialog): boolean =>
  lettersOut(reveal, dialog) === Infinity;

/** The rest of the page at once (a press while it is still appearing). */
export function finishPage(reveal: DialogReveal, dialog: Dialog): void {
  stepReveal(reveal, dialog, 0);
  reveal.letters = reveal.length;
}
