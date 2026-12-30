import { Injectable, computed, effect, signal } from '@angular/core';
import { photosFor } from './colours';
import { CartLine, Colour, Product, shippingFor, smallPhoto } from './models';

const CART_KEY = 'siya-bag';
const WISH_KEY = 'siya-wishlist';

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || '') as T;
  } catch {
    return fallback;
  }
}

/** The shopping bag and wishlist. Both are kept on this device, so they survive a refresh. */
@Injectable({ providedIn: 'root' })
export class CartService {
  readonly lines = signal<CartLine[]>(read(CART_KEY, []));
  readonly wishlist = signal<string[]>(read(WISH_KEY, []));
  readonly drawerOpen = signal(false);

  readonly count = computed(() => this.lines().reduce((n, l) => n + l.qty, 0));
  readonly subtotal = computed(() => this.lines().reduce((n, l) => n + l.qty * l.price, 0));
  readonly shipping = computed(() => shippingFor(this.subtotal()));
  readonly total = computed(() => this.subtotal() + this.shipping());
  /** How much more to spend for free shipping (R10). */
  readonly toFreeShipping = computed(() => Math.max(0, 1000 - this.subtotal()));

  constructor() {
    effect(() => localStorage.setItem(CART_KEY, JSON.stringify(this.lines())));
    effect(() => localStorage.setItem(WISH_KEY, JSON.stringify(this.wishlist())));
    // Another tab changed the bag: follow it.
    window.addEventListener('storage', (e) => {
      if (e.key === CART_KEY) this.lines.set(read(CART_KEY, []));
      if (e.key === WISH_KEY) this.wishlist.set(read(WISH_KEY, []));
    });
  }

  private same(l: CartLine, productId: string, colour: string, size: string) {
    return l.productId === productId && l.colour.name === colour && l.size === size;
  }

  add(product: Product, colour: Colour, size: string, qty = 1): void {
    this.lines.update((lines) => {
      const found = lines.find((l) => this.same(l, product.id, colour.name, size));
      if (found) {
        return lines.map((l) => (l === found ? { ...l, qty: Math.min(10, l.qty + qty) } : l));
      }
      return [
        ...lines,
        { productId: product.id, name: product.name, kind: product.kind, image: smallPhoto(photosFor(product, colour)[0]?.src ?? ''), colour: { name: colour.name, hex: colour.hex }, size, price: product.price, qty },
      ];
    });
  }

  setQty(line: CartLine, qty: number): void {
    if (qty < 1) return this.remove(line);
    this.lines.update((lines) => lines.map((l) => (l === line ? { ...l, qty: Math.min(10, qty) } : l)));
  }

  remove(line: CartLine): void {
    this.lines.update((lines) => lines.filter((l) => l !== line));
  }

  clear(): void {
    this.lines.set([]);
  }

  isWished(id: string): boolean {
    return this.wishlist().includes(id);
  }

  toggleWish(id: string): void {
    this.wishlist.update((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  }
}
