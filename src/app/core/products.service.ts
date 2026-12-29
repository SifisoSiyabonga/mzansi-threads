import { Injectable, computed, signal } from '@angular/core';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { MAX_PRICE_CENTS, Product } from './models';
import catalog from '../data/catalog.json';

/** The starting collection (used by the admin's "Load the sample collection" button). */
export const SAMPLE_CATALOG = catalog as Product[];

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
        this.products.set(list);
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

  async loadSamples(): Promise<void> {
    const batch = writeBatch(db);
    for (const { id, ...data } of SAMPLE_CATALOG) {
      batch.set(doc(db, 'products', id), { ...data, createdAt: serverTimestamp() });
    }
    await batch.commit();
  }
}
