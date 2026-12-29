// Shapes of the data the shop works with. Prices are whole cents (R4.50 = 450).

/** No item in the shop may cost more than this (R5.00). Firestore rules enforce it too. */
export const MAX_PRICE_CENTS = 500;

export const CATEGORIES = ['Tops', 'Bottoms', 'Outerwear', 'Dresses', 'Footwear', 'Accessories'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Which drawing the shop uses for a product (there are no photos: every garment is drawn). */
export const GARMENT_KINDS = [
  'tee', 'hoodie', 'jacket', 'dress', 'trousers', 'shorts',
  'skirt', 'cap', 'beanie', 'sneaker', 'socks', 'tote',
] as const;
export type GarmentKind = (typeof GARMENT_KINDS)[number];

export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'One size', '4', '5', '6', '7', '8', '9', '10'] as const;

export interface Colour {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;          // cents, 1..500
  was?: number | null;    // old price in cents, for items on sale
  category: Category;
  kind: GarmentKind;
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
