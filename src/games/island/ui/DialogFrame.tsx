import type { CSSProperties, JSX } from 'react';
import type { DialogPicture } from '../state';
import './dialogBox.css';

/** Inside the frame (px) on a big screen and on a phone: art is enlarged in whole steps to fit. */
const ROOM = { large: 90, small: 72 };
const fit = ({ width, height }: DialogPicture, room: number): number =>
  Math.max(1, Math.floor(room / Math.max(width, height)));

/** The small frame on the message box: a villager's face, or the thing you've just found. */
export function DialogFrame({
  picture,
  isItem = false,
}: {
  readonly picture: DialogPicture;
  readonly isItem?: boolean;
}): JSX.Element {
  const size = {
    '--picture-width': picture.width,
    '--picture-fit-large': fit(picture, ROOM.large),
    '--picture-fit-small': fit(picture, ROOM.small),
  };
  return (
    <span className={`island-dialog-frame${isItem ? ' is-item' : ''}`} aria-hidden="true">
      <img src={picture.url} alt="" style={size as CSSProperties} />
    </span>
  );
}
