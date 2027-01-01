// A message's text in pieces, as the message box draws it: words, key words in colour (`*like this*`) and
// the little arrows of a signpost (see `compass.ts`).
import { ARROW_TOKEN } from './compass';

export type TextPiece =
  | { readonly kind: 'text'; readonly text: string; readonly isKey: boolean }
  | { readonly kind: 'arrow'; readonly heading: string };

const KEY_WORDS = /\*([^*\n]+)\*/g;
const TOKEN = new RegExp(`${ARROW_TOKEN.source}|${KEY_WORDS.source}`, 'g');

/** Words the message box should show in colour (a name, a place, the way there). */
export const keyWords = (words: string): string => `*${words}*`;

export function textPieces(message: string): readonly TextPiece[] {
  const pieces: TextPiece[] = [];
  let last = 0;
  const plain = (to: number): void => {
    if (to > last) pieces.push({ kind: 'text', text: message.slice(last, to), isKey: false });
  };
  for (const match of message.matchAll(TOKEN)) {
    const [whole, heading, words] = match;
    plain(match.index);
    if (heading) pieces.push({ kind: 'arrow', heading });
    else if (words) pieces.push({ kind: 'text', text: words, isKey: true });
    last = match.index + whole.length;
  }
  plain(message.length);
  return pieces;
}

/** How many letters a piece takes to appear (an arrow counts as one). */
export const pieceLength = (piece: TextPiece): number =>
  piece.kind === 'text' ? piece.text.length : 1;

export const lettersIn = (message: string): number =>
  textPieces(message).reduce((sum, piece) => sum + pieceLength(piece), 0);

/** Fills in the way to the workspace, in colour together with the words round it. */
export function tellTheWay(page: string, direction: string): string {
  return page.replace(/(?:log lodge )?\{studio\}(?: of here)?/g, (words) =>
    keyWords(words.replace('{studio}', direction)),
  );
}
