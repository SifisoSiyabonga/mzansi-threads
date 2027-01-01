import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { onSnapshot, doc } from 'firebase/firestore';
import { db } from '../core/firebase';
import { Order, OrderStatus } from '../core/models';
import { OrdersService } from '../core/orders.service';
import { Icon, RandPipe, ToastService } from '../shared/ui';

export const STATUS_STEPS: OrderStatus[] = ['placed', 'packed', 'shipped', 'delivered'];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Order placed', packed: 'Packed', shipped: 'On its way', delivered: 'Delivered', cancelled: 'Cancelled',
};

/** /orders: the customer's order history. */
@Component({
  selector: 'app-orders',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, RandPipe],
  template: `
    <section class="container page">
      <span class="eyebrow">Your account</span>
      <h1 class="page-title">My orders</h1>

      @if (loading()) {
        <div class="list">@for (n of [1, 2]; track n) { <div class="skeleton" style="height:120px"></div> }</div>
      } @else if (error()) {
        <p class="alert">{{ error() }}</p>
      } @else if (orders().length) {
        <div class="list">
          @for (o of orders(); track o.id) {
            <a class="order" [routerLink]="['/orders', o.id]">
              <div class="thumbs">
                @for (l of o.items.slice(0, 3); track $index) {
                  <img class="t" [src]="l.image" [alt]="l.name" />
                }
              </div>
              <div class="info">
                <strong>Order #{{ o.id.slice(0, 6).toUpperCase() }}</strong>
                <span class="muted">{{ o.createdAt | date: 'd MMM y, HH:mm' }} · {{ count(o) }} {{ count(o) === 1 ? 'item' : 'items' }}</span>
              </div>
              <span class="status" [attr.data-s]="o.status">{{ label[o.status] }}</span>
              <strong class="total">{{ o.total | rand }}</strong>
            </a>
          }
        </div>
      } @else {
        <div class="empty">
          <p class="muted">You haven't ordered anything yet.</p>
          <a routerLink="/shop" class="btn">Start shopping</a>
        </div>
      }
    </section>
  `,
  styles: `
    .page-title { margin: 8px 0 32px; }
    .list { display: grid; gap: 14px; max-width: 900px; }
    .order { display: grid; grid-template-columns: auto 1fr auto auto; gap: 20px; align-items: center; padding: 18px 22px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--white); transition: border-color 0.2s, transform 0.3s var(--ease); }
    .order:hover { border-color: var(--ink); transform: translateY(-2px); }
    .thumbs { display: flex; }
    .t { width: 56px; height: 70px; object-fit: cover; object-position: center 30%; margin-left: -12px; border-radius: 12px; border: 2px solid var(--white); background: var(--cream); }
    .t:first-child { margin-left: 0; }
    .info { display: grid; }
    .info .muted { font-size: 14px; }
    .total { font-size: 18px; }
    .status { padding: 6px 12px; border-radius: 999px; font-size: 13px; font-weight: 600; white-space: nowrap; background: var(--clay-soft); color: var(--clay-dark); }
    .status[data-s='packed'], .status[data-s='shipped'] { background: #f6ecd2; color: #7a5a12; }
    .status[data-s='delivered'] { background: var(--olive-soft); color: var(--olive); }
    .status[data-s='cancelled'] { background: #eee; color: var(--muted); }
    .empty { display: grid; justify-items: start; gap: 16px; }
    @media (max-width: 600px) {
      .order { grid-template-columns: 1fr auto; }
      .thumbs { grid-column: span 2; }
    }
  `,
})
export class Orders {
  private readonly service = inject(OrdersService);
  protected readonly orders = signal<Order[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly label = STATUS_LABEL;
  protected count = (o: Order) => o.items.reduce((n, l) => n + l.qty, 0);

  constructor() {
    const stop = this.service.watchMine(
      (list) => { this.orders.set(list); this.loading.set(false); },
      () => { this.error.set('We couldn’t load your orders. Please refresh.'); this.loading.set(false); },
    );
    inject(DestroyRef).onDestroy(stop);
  }
}

/** /orders/:id: one order, with live tracking. */
@Component({
  selector: 'app-order-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, Icon, RandPipe],
  template: `
    <section class="container page">
      @if (order(); as o) {
        @if (placed()) {
          <div class="thanks rise">
            <div class="tick"><app-icon name="check" [size]="34" /></div>
            <div>
              <span class="eyebrow">Thank you!</span>
              <h1 class="page-title">Your order is in.</h1>
              <p class="muted">We've saved order <strong>#{{ o.id.slice(0, 6).toUpperCase() }}</strong>. You can follow it here; this page updates by itself.</p>
              @if (email(); as state) {
                <p class="muted mail" role="status">{{ mailText[state] }}</p>
              }
            </div>
          </div>
        } @else {
          <a routerLink="/orders" class="back"><app-icon name="back" [size]="18" /> All orders</a>
          <h1 class="page-title">Order #{{ o.id.slice(0, 6).toUpperCase() }}</h1>
          <p class="muted">Placed {{ o.createdAt | date: 'd MMMM y, HH:mm' }}</p>
        }

        <div class="layout">
          <div class="main">
            <div class="track card">
              @if (o.status === 'cancelled') {
                <p class="cancelled">This order was cancelled.</p>
              } @else {
                <ol class="steps">
                  @for (s of steps; track s; let i = $index) {
                    <li [class.done]="i <= stepIndex(o)" [class.now]="i === stepIndex(o)">
                      <span class="dot">@if (i <= stepIndex(o)) { <app-icon name="check" [size]="14" /> }</span>
                      <span>{{ label[s] }}</span>
                    </li>
                  }
                </ol>
              }
            </div>

            <ul class="items card">
              @for (l of o.items; track $index) {
                <li>
                  <img class="thumb" [src]="l.image" [alt]="l.name" />
                  <div class="li-info">
                    <a [routerLink]="['/product', l.productId]"><strong>{{ l.name }}</strong></a>
                    <span class="muted">{{ l.colour.name }} · {{ l.size }} · Qty {{ l.qty }}</span>
                  </div>
                  <span>{{ l.price * l.qty | rand }}</span>
                </li>
              }
            </ul>
          </div>

          <aside class="side">
            <div class="card box">
              <h2>Summary</h2>
              <div class="row"><span>Subtotal</span><span>{{ o.subtotal | rand }}</span></div>
              <div class="row"><span>Delivery</span><span>{{ o.shipping ? (o.shipping | rand) : 'Free' }}</span></div>
              <div class="row total"><span>Total</span><span>{{ o.total | rand }}</span></div>
              <p class="muted small">No payment has been taken for this order.</p>
            </div>
            <div class="card box">
              <h2>Delivering to</h2>
              <p>{{ o.address.fullName }}<br />{{ o.address.street }}<br />{{ o.address.suburb }}, {{ o.address.city }}<br />{{ o.address.province }}, {{ o.address.postalCode }}<br /><span class="muted">{{ o.address.phone }}</span></p>
            </div>
            @if (o.status === 'placed') {
              <button type="button" class="btn btn-ghost btn-block" (click)="cancel(o)" [disabled]="busy()">Cancel this order</button>
            }
            <a routerLink="/shop" class="btn btn-block">Keep shopping</a>
          </aside>
        </div>
      } @else if (loading()) {
        <div class="skeleton" style="height:320px"></div>
      } @else {
        <h1 class="page-title">Order not found</h1>
        <p class="muted" style="margin:12px 0 20px">It may belong to another account.</p>
        <a routerLink="/orders" class="btn">My orders</a>
      }
    </section>
  `,
  styles: `
    .back { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 14px; font-weight: 600; color: var(--muted); }
    .thanks { display: flex; gap: 22px; align-items: center; padding: 32px; margin-bottom: 32px; border-radius: var(--radius-lg); background: var(--olive-soft); }
    .tick { flex-shrink: 0; display: grid; place-items: center; width: 72px; height: 72px; border-radius: 50%; background: var(--olive); color: var(--white); animation: pop 0.7s var(--ease) both; }
    @keyframes pop { from { transform: scale(0); } }
    .thanks .page-title { margin: 6px 0; }
    .layout { display: grid; grid-template-columns: 1.4fr 1fr; gap: 32px; align-items: start; margin-top: 28px; }
    .main, .side { display: grid; gap: 18px; }
    .track { padding: 26px; }
    .steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 0; padding: 0; list-style: none; }
    .steps li { position: relative; display: grid; justify-items: center; gap: 10px; text-align: center; font-size: 14px; color: var(--muted); }
    .steps li::before { content: ''; position: absolute; top: 13px; left: -50%; width: 100%; height: 2px; background: var(--line); z-index: 0; }
    .steps li:first-child::before { display: none; }
    .steps li.done::before { background: var(--olive); }
    .steps li.done { color: var(--ink); font-weight: 600; }
    .dot { position: relative; z-index: 1; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--white); border: 2px solid var(--line); color: var(--white); }
    .done .dot { background: var(--olive); border-color: var(--olive); }
    .now .dot { box-shadow: 0 0 0 6px var(--olive-soft); }
    .cancelled { color: var(--danger); font-weight: 600; }
    .items { margin: 0; padding: 8px 22px; list-style: none; }
    .items li { display: flex; align-items: center; gap: 16px; padding: 14px 0; border-bottom: 1px solid var(--line); }
    .items li:last-child { border: 0; }
    .thumb { flex-shrink: 0; width: 70px; height: 88px; object-fit: cover; object-position: center 30%; border-radius: 12px; background: var(--cream); }
    .li-info { flex: 1; display: grid; font-size: 15px; }
    .li-info .muted { font-size: 14px; }
    .box { display: grid; gap: 10px; padding: 22px; }
    .box h2 { font-size: 24px; margin-bottom: 4px; }
    .row { display: flex; justify-content: space-between; color: var(--ink-soft); }
    .row.total { padding-top: 10px; border-top: 1px solid var(--line); font-weight: 700; font-size: 19px; color: var(--ink); }
    .small { font-size: 13px; }
    @media (max-width: 860px) { .layout { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 600px) {
      .thanks { flex-direction: column; align-items: start; padding: 24px; }
      .steps li { font-size: 12px; }
    }
  `,
})
export class OrderDetail {
  private readonly service = inject(OrdersService);
  private readonly toast = inject(ToastService);

  readonly id = input.required<string>();
  readonly placedParam = input<string>('', { alias: 'placed' });

  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly steps = STATUS_STEPS;
  protected readonly label = STATUS_LABEL;
  protected placed = () => this.placedParam() === '1';
  protected email = () => {
    const email = this.service.email();
    return email?.orderId === this.id() ? email.state : null;
  };
  protected readonly mailText = {
    sending: 'Sending the details to your email…',
    sent: 'We’ve emailed you the details. If you can’t see the email, look in your spam folder.',
    failed: 'We couldn’t send the email, but your order is safe and you can always find it here.',
  };
  protected stepIndex = (o: Order) => STATUS_STEPS.indexOf(o.status);

  private stop: (() => void) | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop?.());
  }

  ngOnInit() {
    // Live: when the shop owner moves the order along, the tracker updates by itself.
    this.stop = onSnapshot(
      doc(db, 'orders', this.id()),
      (snap) => {
        const data = snap.data();
        this.order.set(data ? { ...(data as Order), id: snap.id, createdAt: data['createdAt']?.toMillis?.() ?? Date.now() } : null);
        this.loading.set(false);
      },
      () => { this.order.set(null); this.loading.set(false); },
    );
  }

  protected async cancel(o: Order) {
    if (!confirm('Cancel this order?')) return;
    this.busy.set(true);
    try {
      await this.service.cancel(o.id);
      this.toast.show('Your order was cancelled', 'info');
    } catch {
      this.toast.show('This order can no longer be cancelled', 'error');
    } finally {
      this.busy.set(false);
    }
  }
}
