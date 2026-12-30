import { familyOf } from './colours';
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
  activewear: 'Activewear', sportswear: 'Activewear', gym: 'Activewear',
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
  for (const raw of q.toLowerCase().replace(/['’]/g, '').replace(/\bt[\s-]?shirts?\b/g, 'tee').split(/[^a-z0-9]+/).filter(Boolean)) {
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
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && /(sh|ch|x|ss)es$/.test(w)) return w.slice(0, -2);
  return w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
}

/** Other words people use for the same thing. */
const SAME_AS: Record<string, string[]> = {
  handbag: ['bag'], purse: ['purse', 'bag'], takkie: ['sneaker'], takky: ['sneaker'], tekkie: ['sneaker'], trainer: ['sneaker'],
  jersey: ['jumper', 'sweatshirt', 'cardigan'], sweater: ['jumper', 'sweatshirt'], jumper: ['jumper'],
  pant: ['trouser', 'jogger'], trackpant: ['jogger'], sweatpant: ['jogger'], trouser: ['trouser'],
  ankara: ['african'], shweshwe: ['african'], traditional: ['african'],
  slipper: ['slide', 'mule'], sandal: ['sandal', 'slide'], flat: ['flat', 'ballerina'], gown: ['gown'],
  tshirt: ['tee'], shirt: ['shirt', 'polo'], blouse: ['blouse'], hat: ['cap'], gray: ['grey'], navy: ['navy', 'indigo'], gold: ['gold'],
};

const wordsOf = (text: string) => new Set(text.toLowerCase().split(/[^a-z]+/).filter(Boolean).map(singular));

function hasAll(text: Set<string>, words: string[]): boolean {
  return words.every((w) => {
    const base = singular(w);
    return (SAME_AS[base] ?? [base]).some((x) => text.has(x) || (x.length > 3 && [...text].some((t) => t.startsWith(x))));
  });
}

/**
 * Finds pieces by name, colour and category first. Only when nothing fits does it look in the
 * descriptions, so "pink shorts" doesn't bring up a pink polo with short sleeves.
 */
export function searchProducts(list: Product[], words: string[]): Product[] {
  if (!words.length) return list;
  const strong = list.filter((p) => hasAll(wordsOf([p.name, p.category === 'Activewear' ? 'activewear' : p.category, ...p.colours.flatMap((c) => [c.name, familyOf(c)])].join(' ')), words));
  return strong.length ? strong : list.filter((p) => hasAll(wordsOf([p.name, p.description, ...p.details, ...p.colours.flatMap((c) => [c.name, familyOf(c)])].join(' ')), words));
}
