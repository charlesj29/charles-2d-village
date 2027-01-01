import { useEffect, useRef, useState, type JSX, type MouseEvent } from 'react';
import type { PortfolioImage } from '../core/content/portfolio';
import './portfolioShot.css';

/** A picture taller than wide (a long chat) is read from the top down; the others fit the screen. */
const tallClass = (image: PortfolioImage): string => (image.height > image.width ? ' is-tall' : '');

/** The picture at full size over everything; any click, or Esc, Space or Enter, closes it. */
function FullPicture({
  image,
  src,
  onClose,
}: {
  readonly image: PortfolioImage;
  readonly src: string;
  readonly onClose: () => void;
}): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    // The card underneath turns its pages and closes with the same keys: while the picture is
    // up they belong to the picture alone (the browser still acts on them).
    const keepKeys = (event: KeyboardEvent): void => event.stopPropagation();
    window.addEventListener('keydown', keepKeys, true);
    // (No close() here: it would report back as if the visitor had closed it. Leaving the page is enough.)
    return () => window.removeEventListener('keydown', keepKeys, true);
  }, []);

  return (
    <dialog
      ref={dialog}
      className="portfolio-full"
      aria-label="Screenshots, full size"
      // (Esc: the browser closes the dialog itself.)
      onClose={onClose}
      onClick={(event) => {
        event.stopPropagation();
        onClose();
      }}
    >
      <button type="button" className="portfolio-full-close" aria-label="Close">
        ×
      </button>
      <div className={`portfolio-full-scroll${tallClass(image)}`}>
        <img src={src} alt={image.alt} width={image.width} height={image.height} />
      </div>
    </dialog>
  );
}

/** A page's screenshots, there as soon as the page opens; a click or tap shows them full size. */
export function PortfolioShot({
  image,
  src,
}: {
  readonly image: PortfolioImage;
  readonly src: string;
}): JSX.Element {
  const [isFull, setIsFull] = useState(false);
  const open = (event: MouseEvent<HTMLButtonElement>): void => {
    event.currentTarget.blur(); // or Space would press it again
    setIsFull(true);
  };
  return (
    <>
      <button
        type="button"
        className={`portfolio-shot${tallClass(image)}`}
        onClick={open}
        aria-label={`See full size: ${image.alt}`}
        title="See full size"
      >
        {/* (Its size is named, so the words below don't jump when it arrives.) */}
        <img src={src} alt="" width={image.width} height={image.height} loading="lazy" />
      </button>
      {isFull && <FullPicture image={image} src={src} onClose={() => setIsFull(false)} />}
    </>
  );
}
