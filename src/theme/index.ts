export type Palette = {
  background: string;
  surface: string;
  soft: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentOn: string;
  accentSoft: string;
  highlight: string;
  white: string;
  danger: string;
  dangerSoft: string;
};

export const brandColors = {
  ink: '#1B264F',
  primary: '#C8102E',
  primaryBright: '#EF3740',
};

export const lightPalette: Palette = {
  background: '#F7F8FB',
  surface: '#FFFFFF',
  soft: '#F4F6FA',
  text: '#1B264F',
  muted: '#5C6578',
  border: '#D7DBE6',
  accent: '#C8102E',
  accentOn: '#FFFFFF',
  accentSoft: '#FCECEF',
  highlight: '#EF3740',
  white: '#FFFFFF',
  danger: '#C8102E',
  dangerSoft: '#FCECEF',
};

export const darkPalette: Palette = {
  background: '#101522',
  surface: '#1B2640',
  soft: '#242F4D',
  text: '#F7F8FB',
  muted: '#B6BECD',
  border: '#36435B',
  accent: '#FF7884',
  accentOn: '#1B264F',
  accentSoft: '#452630',
  highlight: '#FF9AA1',
  white: '#FFFFFF',
  danger: '#B72D45',
  dangerSoft: '#40212E',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
};
