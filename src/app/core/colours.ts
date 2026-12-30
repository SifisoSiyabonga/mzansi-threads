import { Colour, Photo, Product } from './models';

/** The colour groups shoppers can filter by. */
export const COLOUR_FAMILIES = [
  { name: 'Black', hex: '#1f1e1c' },
  { name: 'White', hex: '#f7f5f0' },
  { name: 'Grey', hex: '#a7a7a5' },
  { name: 'Beige', hex: '#d9c7a7' },
  { name: 'Brown', hex: '#7a4a2c' },
  { name: 'Red', hex: '#c0392f' },
  { name: 'Orange', hex: '#e07b3c' },
  { name: 'Yellow', hex: '#e3bf47' },
  { name: 'Green', hex: '#5e7148' },
  { name: 'Blue', hex: '#4d74a8' },
  { name: 'Purple', hex: '#8a6fb3' },
  { name: 'Pink', hex: '#e29bb0' },
] as const;

/** Works out the group from the colour itself, for colours that don't name one. */
export function familyOf(c: Colour): string {
  if (c.family) return c.family;
  const n = parseInt(c.hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (l < 0.16) return 'Black';
  if (l > 0.9) return 'White';
  if (s < 0.12) return l > 0.82 ? 'White' : l < 0.24 ? 'Black' : 'Grey';
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 16 || h >= 345) return l > 0.68 ? 'Pink' : 'Red';
  if (h < 48) return l > 0.7 ? 'Beige' : s > 0.65 && l > 0.45 ? 'Orange' : 'Brown';
  if (h < 68) return s < 0.35 && l < 0.5 ? 'Green' : 'Yellow';
  if (h < 170) return 'Green';
  if (h < 255) return 'Blue';
  if (h < 300) return 'Purple';
  return 'Pink';
}

/** The photos of one colour. Older products keep all their photos on the product itself. */
export function photosFor(p: Product, c: Colour | undefined): Photo[] {
  return c?.photos?.length ? c.photos : p.photos;
}

/** Position of the colour that best fits a filter or search word, or 0. */
export function preferredColour(p: Product, wanted: string[]): number {
  const words = wanted.map((w) => w.toLowerCase()).filter(Boolean);
  if (!words.length) return 0;
  const i = p.colours.findIndex((c) => words.some((w) => familyOf(c).toLowerCase() === w || c.name.toLowerCase().split(/[^a-z]+/).includes(w)));
  return Math.max(0, i);
}
