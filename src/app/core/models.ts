// Shapes of the data the shop works with. Prices are whole cents (R4.50 = 450).

/** No item in the shop may cost more than this (R5.00). Firestore rules enforce it too. */
export const MAX_PRICE_CENTS = 500;

export const CATEGORIES = ['Tops', 'Bottoms', 'Dresses', 'Outerwear', 'Activewear', 'Footwear', 'Accessories'] as const;

/** Who a piece is for. Unisex pieces show in both the Men and Women departments. */
export const GENDERS = ['Women', 'Men', 'Unisex'] as const;
export type Gender = (typeof GENDERS)[number];
export type Category = (typeof CATEGORIES)[number];

/** The kind of garment (used for small fallback drawings, e.g. the empty bag). */
export const GARMENT_KINDS = [
  'tee', 'hoodie', 'jacket', 'dress', 'trousers', 'shorts',
  'skirt', 'cap', 'beanie', 'sneaker', 'socks', 'tote',
] as const;
export type GarmentKind = (typeof GARMENT_KINDS)[number];

export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One size', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] as const;

/** A product photo: the file and which angle it shows. */
export interface Photo {
  src: string;            // e.g. /photos/denim-jacket-1.jpg (a smaller copy sits next to it as -1-sm.jpg)
  view: string;           // Front, Back, Side, Detail...
}

/** A colour a piece comes in. Each colour has its own photos, so choosing it shows the real thing. */
export interface Colour {
  name: string;
  hex: string;
  family?: string;        // Black, White, Blue... for the colour filter
  photos?: Photo[];
  credit?: { by: string; url: string } | null;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;          // cents, 1..500
  was?: number | null;    // old price in cents, for items on sale
  category: Category;
  gender: Gender;
  kind: GarmentKind;      // only used for small drawings where there is no photo
  photos: Photo[];        // photos of the first colour, first one is the main photo
  credit?: { by: string; url: string } | null;
  colours: Colour[];
  sizes: string[];
  badge?: 'New' | 'Bestseller' | 'Sale' | null;
  featured: boolean;
  details: string[];
  createdAt?: number;     // milliseconds
}

export interface CartLine {
  productId: string;
  name: string;
  kind: GarmentKind;
  image: string;
  colour: Colour;
  size: string;
  price: number;
  qty: number;
}

export type OrderStatus = 'placed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';

export interface Address {
  fullName: string;
  phone: string;
  street: string;
  suburb: string;
  city: string;
  province: string;
  postalCode: string;
}

export interface Order {
  id: string;
  userId: string;
  email: string;
  items: CartLine[];
  subtotal: number;
  shipping: number;
  total: number;
  address: Address;
  status: OrderStatus;
  createdAt: number;
}

export interface Profile {
  name: string;
  email: string;
  role: 'customer' | 'admin';
}

export const PROVINCES = [
  'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo',
  'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape',
];

/** Shipping is a flat R1.00, free from R10.00. */
export function shippingFor(subtotal: number): number {
  return subtotal === 0 || subtotal >= 1000 ? 0 : 100;
}

/** The small copy of a photo, for cards, the bag and thumbnails. */
export function smallPhoto(src: string): string {
  return src.startsWith('/photos/') ? src.replace(/\.jpg$/, '-sm.jpg') : src;
}
