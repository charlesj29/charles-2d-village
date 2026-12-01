// The letters the postman leaves in the cottage mailbox: one a day, in turn. They
// say where to find the portfolio, in the portfolio's own voice (facts from the CV
// only, neutral sentences). `{studio}` becomes the way from the mailbox to the workspace.

/** What comes before every letter. */
export const LETTER_FOR_YOU = 'A letter for you!';

export const LETTERS: readonly (readonly string[])[] = [
  // Where to find the projects.
  [
    'The workspace is {studio} of here: the log lodge with the carved sign.',
    'The phones on its wall each hold a project: Tokoplas, Poly, the Seller and Driver apps, klikUMKM.',
    'Walk up to a phone to see what is on it.',
  ],
  // The skills.
  [
    'Flutter, Dart, Go, JavaScript, SQL and LLM integration, among other skills.',
    'The whole list is on the tech bookshelf in the workspace, {studio} of here.',
  ],
  // The Résumé.
  [
    'In a hurry? The whole portfolio also fits on one page: the Résumé.',
    'Its button, with a sheet of paper on it, is at the top left.',
  ],
  // How to get in touch.
  [
    'Questions, ideas or a role in mind? A message is welcome anytime.',
    'The post desk in the workspace, {studio} of here, has the email address, WhatsApp and the CV.',
  ],
];

/** The postman, once there is a letter in the mailbox. */
export const LETTER_WAITING = 'There is a letter for you in the cottage mailbox!';
