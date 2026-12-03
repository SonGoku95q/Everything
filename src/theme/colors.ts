export type Palette = {
  bg: string;
  card: string;
  cardAlt: string;
  text: string;
  textSoft: string;
  muted: string;
  border: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  income: string;
  incomeSoft: string;
  expense: string;
  expenseSoft: string;
  warn: string;
  warnSoft: string;
  shadow: string;
};

/** "Morning Tea": cream, cocoa and terracotta. */
export const light: Palette = {
  bg: '#FBF5EC',
  card: '#FFFDF8',
  cardAlt: '#F4EADB',
  text: '#3E2C23',
  textSoft: '#6F5A4D',
  muted: '#A08C7F',
  border: '#EADCCB',
  accent: '#C8775A',
  accentSoft: '#F3DED3',
  onAccent: '#FFFDF8',
  income: '#5E8D59',
  incomeSoft: '#E1EBDC',
  expense: '#C0605B',
  expenseSoft: '#F5E0DD',
  warn: '#C98A2E',
  warnSoft: '#F7E8CC',
  shadow: '#7A5236',
};

/** "Cocoa Night": deep brown with soft cream text. */
export const dark: Palette = {
  bg: '#211915',
  card: '#2C221D',
  cardAlt: '#362A24',
  text: '#F5E9DC',
  textSoft: '#D4C0AE',
  muted: '#8F7B6E',
  border: '#43352D',
  accent: '#E0957A',
  accentSoft: '#4A3229',
  onAccent: '#211915',
  income: '#93BA8D',
  incomeSoft: '#2F3A2B',
  expense: '#E39490',
  expenseSoft: '#4A2C2A',
  warn: '#E8B868',
  warnSoft: '#4A3B22',
  shadow: '#000000',
};

/** Colours a workspace or goal can wear. Readable on both themes. */
export const tagColors = ['#C8775A', '#7FA07A', '#D9A441', '#7D9BB5', '#9C7A9E', '#C9736F', '#6FA3A0', '#A88B6A'];
