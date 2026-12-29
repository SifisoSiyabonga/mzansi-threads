import { Category, Gender, Product } from './models';

// Turns what people type in the search box into a filter, so "men shoes",
// "women dresses", "sneakers" or "black tee" all find the right pieces.

const GENDER_WORDS: Record<string, Gender> = {
  men: 'Men', mens: 'Men', man: 'Men', male: 'Men', guys: 'Men', boys: 'Men', him: 'Men',
  women: 'Women', womens: 'Women', woman: 'Women', ladies: 'Women', lady: 'Women', female: 'Women', girls: 'Women', her: 'Women',
};

const CATEGORY_WORDS: Record<string, Category> = {
  shoe: 'Footwear', shoes: 'Footwear', footwear: 'Footwear',
  top: 'Tops', tops: 'Tops',
  bottom: 'Bottoms', bottoms: 'Bottoms',
  dress: 'Dresses', dresses: 'Dresses',
  outerwear: 'Outerwear', jackets: 'Outerwear', coats: 'Outerwear',
  activewear: 'Activewear', sportswear: 'Activewear', gym: 'Activewear', tracksuit: 'Activewear', tracksuits: 'Activewear',
  accessories: 'Accessories',
};

const IGNORE = new Set(['for', 'and', 'the', 'a', 'in', 'of', 's', 'clothes', 'clothing', 'wear', 'items', 'all']);

export interface SearchFilter {
  gender: Gender | null;
  category: Category | null;
  words: string[];
}

export function parseSearch(q: string): SearchFilter {
  const filter: SearchFilter = { gender: null, category: null, words: [] };
  for (const raw of q.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean)) {
    if (GENDER_WORDS[raw] && !filter.gender) filter.gender = GENDER_WORDS[raw];
    else if (CATEGORY_WORDS[raw] && !filter.category) filter.category = CATEGORY_WORDS[raw];
    else if (!IGNORE.has(raw)) filter.words.push(raw);
  }
  return filter;
}

/** Unisex pieces count for both men and women. */
export function forGender(p: Product, g: Gender | null): boolean {
  return !g || p.gender === g || p.gender === 'Unisex';
}

function singular(w: string): string {
  return w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w;
}

export function matchesWords(p: Product, words: string[]): boolean {
  if (!words.length) return true;
  const text = [p.name, p.category, p.gender, p.description, ...p.colours.map((c) => c.name), ...p.details].join(' ').toLowerCase();
  return words.every((w) => text.includes(w) || text.includes(singular(w)));
}
