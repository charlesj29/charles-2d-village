import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { GameState } from '../core/game/gameState';
import { headingAngle } from '../core/systems/compass';
import { lettersOut } from '../core/systems/dialogReveal';
import { pieceLength, textPieces, type TextPiece } from '../core/systems/dialogText';

/** A small pixel arrow, rotated to point the way (signposts). */
function DirectionArrow({ heading }: { readonly heading: string }): JSX.Element {
  return (
    <svg
      className="island-dialog-direction"
      viewBox="0 0 16 16"
      style={{ transform: `rotate(${String(headingAngle(heading))}deg)` }}
    >
      <path d="M2 7h8v2H2zM9 3h2v1h1v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-1v1H9z" fill="currentColor" />
    </svg>
  );
}

/** One piece in two halves, the letters that are out and the rest (see-through, so no line ever jumps). */
function Piece({ piece }: { readonly piece: TextPiece }): JSX.Element {
  if (piece.kind === 'arrow') {
    return (
      <span className="is-to-come">
        <DirectionArrow heading={piece.heading} />
      </span>
    );
  }
  return (
    <span className={piece.isKey ? 'island-dialog-key' : undefined}>
      <span />
      <span className="is-to-come">{piece.text}</span>
    </span>
  );
}

/** Shows the first `letters` letters of the pieces drawn in `line`. */
function showLetters(line: HTMLElement, pieces: readonly TextPiece[], letters: number): void {
  let before = 0;
  pieces.forEach((piece, index) => {
    const drawn = line.children[index];
    const out = Math.max(0, Math.min(pieceLength(piece), letters - before));
    before += pieceLength(piece);
    if (!drawn) return;
    if (piece.kind === 'arrow') {
      drawn.classList.toggle('is-to-come', out === 0);
      return;
    }
    const [shown, rest] = drawn.children;
    if (!shown || !rest || shown.textContent.length === out) return;
    shown.textContent = piece.text.slice(0, out);
    rest.textContent = piece.text.slice(out);
  });
}

interface DialogWordsProps {
  readonly game: GameState;
  readonly message: string;
  /** All of it is out. */
  readonly onWhole: () => void;
}

/**
 * A page's words, as many letters as the game has let out (`core/systems/dialogReveal.ts`). The letters go
 * straight into the page, not through React. Mount it afresh for each page (by key).
 */
export function DialogWords({ game, message, onWhole }: DialogWordsProps): JSX.Element {
  const line = useRef<HTMLParagraphElement>(null);
  const pieces = useMemo(() => textPieces(message), [message]);
  const whole = useRef(onWhole);
  useEffect(() => {
    whole.current = onWhole;
  }, [onWhole]);
  useEffect(() => {
    let frame = 0;
    const draw = (): void => {
      const letters = game.dialog ? lettersOut(game.reveal, game.dialog) : Infinity;
      if (line.current) showLetters(line.current, pieces, letters);
      if (letters === Infinity) whole.current();
      else frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [game, pieces]);
  return (
    <p className="island-dialog-text" ref={line} aria-hidden="true">
      {pieces.map((piece, index) => (
        <Piece key={index} piece={piece} />
      ))}
    </p>
  );
}
