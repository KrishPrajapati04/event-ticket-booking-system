export const acceptedPasswordCases = [
  ['ASCII', 'a'.repeat(72)],
  ['multibyte', '\u00e9'.repeat(36)]
];

export const oversizedPasswordCases = [
  ['ASCII', 'a'.repeat(73)],
  ['multibyte', '\u00e9'.repeat(37)]
];
