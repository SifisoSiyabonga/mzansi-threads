import { Injectable, inject } from '@angular/core';
import {
  Unsubscribe,
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AuthService } from './auth.service';
import { CartService } from './cart.service';
import { db } from './firebase';
import { Address, Order, OrderStatus } from './models';

function toOrder(id: string, data: Record<string, any>): Order {
  return { ...(data as Order), id, createdAt: data['createdAt']?.toMillis?.() ?? Date.now() };
}

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);

  /** Saves the bag as an order. This is a demo checkout: no money changes hands. */
  async place(address: Address): Promise<string> {
    const user = this.auth.user();
    if (!user) throw new Error('Please sign in first.');
    const items = this.cart.lines();
    if (!items.length) throw new Error('Your bag is empty.');

    const ref = await addDoc(collection(db, 'orders'), {
      userId: user.uid,
      email: user.email,
      items,
      subtotal: this.cart.subtotal(),
      shipping: this.cart.shipping(),
      total: this.cart.total(),
      address,
      status: 'placed',
      createdAt: serverTimestamp(),
    });
    this.cart.clear();
    return ref.id;
  }

  async get(id: string): Promise<Order | null> {
    const snap = await getDoc(doc(db, 'orders', id));
    return snap.exists() ? toOrder(snap.id, snap.data()) : null;
  }

  /** The signed-in customer's orders, newest first, kept up to date. */
  watchMine(cb: (orders: Order[]) => void, onError: () => void): Unsubscribe {
    const uid = this.auth.user()?.uid ?? '';
    const q = query(collection(db, 'orders'), where('userId', '==', uid));
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => toOrder(d.id, d.data())).sort((a, b) => b.createdAt - a.createdAt)),
      onError,
    );
  }

  /** Admin: every order, newest first, kept up to date. */
  watchAll(cb: (orders: Order[]) => void, onError: () => void): Unsubscribe {
    return onSnapshot(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc')),
      (snap) => cb(snap.docs.map((d) => toOrder(d.id, d.data()))),
      onError,
    );
  }

  setStatus(id: string, status: OrderStatus): Promise<void> {
    return updateDoc(doc(db, 'orders', id), { status });
  }

  /** A customer can cancel their own order while it hasn't been packed yet. */
  cancel(id: string): Promise<void> {
    return updateDoc(doc(db, 'orders', id), { status: 'cancelled' });
  }
}
