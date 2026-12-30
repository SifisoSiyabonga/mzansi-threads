import { Injectable, computed, signal } from '@angular/core';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { MAX_PRICE_CENTS, Product } from './models';

/** Takes one piece from each category in turn, so the shop shows a mix instead of ten dresses in a row. */
function mixCategories(list: Product[]): Product[] {
  const groups = new Map<string, Product[]>();
  for (const p of list) groups.set(p.category, [...(groups.get(p.category) ?? []), p]);
  const out: Product[] = [];
  for (let i = 0; out.length < list.length; i++) {
    for (const g of groups.values()) if (g[i]) out.push(g[i]);
  }
  return out;
}

function toProduct(id: string, data: Record<string, any>): Product {
  return {
    ...(data as Product),
    id,
    createdAt: data['createdAt']?.toMillis?.() ?? 0,
  };
}

@Injectable({ providedIn: 'root' })
export class ProductsService {
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly featured = computed(() => this.products().filter((p) => p.featured));
  readonly newIn = computed(() => this.products().filter((p) => p.badge === 'New'));
  readonly onSale = computed(() => this.products().filter((p) => p.was && p.was > p.price));

  constructor() {
    // Live: when the admin changes a product, every open shop page updates by itself.
    onSnapshot(
      collection(db, 'products'),
      (snap) => {
        const list = snap.docs.map((d) => toProduct(d.id, d.data()));
        list.sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name));
        this.products.set(mixCategories(list));
        this.loading.set(false);
        this.error.set('');
      },
      () => {
        this.loading.set(false);
        this.error.set('We couldn’t load the shop. Check your connection and refresh.');
      },
    );
  }

  byId(id: string): Product | undefined {
    return this.products().find((p) => p.id === id);
  }

  async save(product: Product): Promise<void> {
    if (!Number.isInteger(product.price) || product.price < 1 || product.price > MAX_PRICE_CENTS) {
      throw new Error('Price must be between R0.01 and R5.00.');
    }
    const { id, createdAt, ...data } = product;
    await setDoc(doc(db, 'products', id), {
      ...data,
      was: data.was ?? null,
      badge: data.badge ?? null,
      createdAt: createdAt ? new Date(createdAt) : serverTimestamp(),
    });
  }

  remove(id: string): Promise<void> {
    return deleteDoc(doc(db, 'products', id));
  }

  /** Fills an empty shop with the starting collection. The list is only downloaded when it is needed. */
  async loadSamples(): Promise<number> {
    const samples = (await import('../data/catalog.json')).default as Product[];
    const batch = writeBatch(db);
    for (const { id, ...data } of samples) {
      batch.set(doc(db, 'products', id), { ...data, createdAt: serverTimestamp() });
    }
    await batch.commit();
    return samples.length;
  }
}
