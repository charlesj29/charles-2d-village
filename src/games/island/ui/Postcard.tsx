import { useEffect, useState, type JSX, type MouseEvent } from 'react';
import { POSTCARD } from '../core/content/postcard';
import type { GameState } from '../core/game/gameState';
import { useIslandUiStore } from '../state';
import { readClock, SEASON_NAMES } from './clockFace';
import { paintPostcard } from './postcardPainter';
import './postcard.css';

/** P takes a postcard (not while a page, panel or door is in the way); Esc closes it. */
const PHOTO_KEY = 'KeyP';

function CameraIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M5 3h6v2h3v1h1v7h-1v1H2v-1H1V6h1V5h3zM7 7h2v1h1v2H9v1H7v-1H6V8h1zM12 6h1v1h-1z"
      />
    </svg>
  );
}

/** Nothing else over the game just now (a postcard would cover it or catch a door's fade). */
function canTakePhoto(): boolean {
  const ui = useIslandUiStore.getState();
  return (
    ui.postcardShot === null &&
    !ui.isResumeOpen &&
    !ui.isJournalOpen &&
    ui.panel === null &&
    !ui.isScreenDark
  );
}

function takePhoto(): void {
  if (canTakePhoto()) useIslandUiStore.getState().requestPhoto();
}

function close(): void {
  useIslandUiStore.getState().setPostcardShot(null);
}

/** The top-left camera button. */
export function PostcardButton(): JSX.Element {
  const onClick = (event: MouseEvent<HTMLButtonElement>): void => {
    event.currentTarget.blur(); // or Space would press it again
    takePhoto();
  };
  return (
    <button
      type="button"
      className="island-hud-button"
      onClick={onClick}
      aria-label={POSTCARD.button}
      title={POSTCARD.buttonTitle}
    >
      <CameraIcon />
    </button>
  );
}

/** Where the island lives (written small on the card). */
function siteAddress(): string {
  return `${window.location.host}${import.meta.env.BASE_URL}`.replace(/\/$/, '');
}

function fileName(): string {
  const now = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  const date = `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `${POSTCARD.fileName}-${date}-${pad(now.getHours())}${pad(now.getMinutes())}.png`;
}

interface PostcardViewProps {
  readonly game: GameState;
  /** The generated island's number, or undefined for the home island. */
  readonly seed?: number;
}

/**
 * The postcard over the game: the picture just taken, framed with a greeting, the season and the
 * time, and a stamp. Save it, share it (where the device can), or close it. The game waits meanwhile.
 */
export function PostcardView({ game, seed }: PostcardViewProps): JSX.Element | null {
  const shot = useIslandUiStore((state) => state.postcardShot);
  const [card, setCard] = useState<{ readonly url: string; readonly file: File } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const open = useIslandUiStore.getState().postcardShot !== null;
      if (event.code === 'Escape' && open) close();
      else if (event.code === PHOTO_KEY && !open) takePhoto();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Frame each new picture (read the clock as it was taken: the game waits while it's open).
  useEffect(() => {
    if (shot === null) return;
    let cancelled = false;
    let url: string | null = null;
    const face = readClock(game);
    const caption = {
      title: seed === undefined ? POSTCARD.fromHome : POSTCARD.fromIsland(seed),
      line: `${SEASON_NAMES[face.season]} · ${face.time} ${face.half}`,
      address: siteAddress(),
      season: face.season,
    };
    paintPostcard(shot, caption)
      .then(async (blob) => {
        if (cancelled) return;
        const address = URL.createObjectURL(blob);
        url = address;
        // (Ready to draw first: an empty little card flashed up before the picture was in it.)
        const picture = new Image();
        picture.src = address;
        await picture.decode();
        if (!cancelled) {
          setCard({ url: address, file: new File([blob], fileName(), { type: 'image/png' }) });
        }
      })
      .catch(() => {
        if (!cancelled) close(); // nothing to show
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
      setCard(null);
    };
  }, [shot, game, seed]);

  if (shot === null || !card) return null;
  const canShare =
    typeof navigator.canShare === 'function' && navigator.canShare({ files: [card.file] });
  const save = (): void => {
    const link = document.createElement('a');
    link.href = card.url;
    link.download = card.file.name;
    link.click();
  };
  const share = (): void => {
    navigator.share({ files: [card.file], text: POSTCARD.shareText }).catch(() => {
      // Cancelled: the postcard stays open.
    });
  };
  const onClose = (event: MouseEvent<HTMLButtonElement>): void => {
    event.currentTarget.blur();
    close();
  };

  return (
    <div className="postcard" role="dialog" aria-modal="true" aria-label={POSTCARD.button}>
      <div className="postcard-sheet">
        <button
          type="button"
          className="postcard-close"
          onClick={onClose}
          aria-label={POSTCARD.close}
        >
          ×
        </button>
        <img className="postcard-picture" src={card.url} alt={POSTCARD.shareText} />
        <div className="postcard-actions">
          <button type="button" className="postcard-action" onClick={save}>
            {POSTCARD.save}
          </button>
          {canShare && (
            <button type="button" className="postcard-action" onClick={share}>
              {POSTCARD.share}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
