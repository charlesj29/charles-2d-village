// The postcard you take with P or the camera button (see ui/Postcard.tsx): its words.

export const POSTCARD = {
  /** The camera button's label and tooltip. */
  button: 'Take a postcard',
  buttonTitle: 'Postcard (P)',
  /** Written on the postcard: from the home island, or from a generated one (its number). */
  fromHome: 'Greetings from the island',
  fromIsland: (seed: number): string => `Greetings from island ${String(seed)}`,
  save: 'Save',
  share: 'Share',
  close: 'Close',
  /** Said with a shared postcard. */
  shareText: 'A postcard from the island',
  /** The saved file's name, before the date. */
  fileName: 'island-postcard',
} as const;
