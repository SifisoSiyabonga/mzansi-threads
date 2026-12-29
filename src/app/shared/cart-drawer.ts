import { ChangeDetectionStrategy, Component, HostListener, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { Garment } from './garment';
import { Icon, RandPipe } from './ui';

@Component({
  selector: 'app-cart-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Garment, Icon, RandPipe],
  template: `
    @if (cart.drawerOpen()) {
      <div class="scrim" (click)="close()"></div>
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="bag-title">
        <header class="d-head">
          <h2 id="bag-title">Your bag <span class="muted">({{ cart.count() }})</span></h2>
          <button class="icon-btn" type="button" (click)="close()" aria-label="Close bag"><app-icon name="close" /></button>
        </header>

        @if (cart.lines().length) {
          <div class="ship">
            @if (cart.toFreeShipping() > 0) {
              <p>You're <strong>{{ cart.toFreeShipping() | rand }}</strong> away from free delivery</p>
            } @else {
              <p><strong>You've unlocked free delivery</strong> 🎉</p>
            }
            <div class="meter"><span [style.width.%]="progress()"></span></div>
          </div>

          <ul class="lines">
            @for (l of cart.lines(); track l.productId + l.colour.name + l.size) {
              <li class="line">
                <a class="thumb" [routerLink]="['/product', l.productId]">
                  <img [src]="l.image" [alt]="l.name" loading="lazy" />
                </a>
                <div class="info">
                  <div class="top">
                    <a [routerLink]="['/product', l.productId]" class="name">{{ l.name }}</a>
                    <strong>{{ l.price * l.qty | rand }}</strong>
                  </div>
                  <p class="muted small">{{ l.colour.name }} · {{ l.size }}</p>
                  <div class="bottom">
                    <div class="qty">
                      <button type="button" (click)="cart.setQty(l, l.qty - 1)" aria-label="One less"><app-icon name="minus" [size]="16" /></button>
                      <span aria-live="polite">{{ l.qty }}</span>
                      <button type="button" (click)="cart.setQty(l, l.qty + 1)" [disabled]="l.qty >= 10" aria-label="One more"><app-icon name="plus" [size]="16" /></button>
                    </div>
                    <button type="button" class="remove" (click)="cart.remove(l)">Remove</button>
                  </div>
                </div>
              </li>
            }
          </ul>

          <footer class="d-foot">
            <div class="sum"><span>Subtotal</span><span>{{ cart.subtotal() | rand }}</span></div>
            <div class="sum"><span>Delivery</span><span>{{ cart.shipping() ? (cart.shipping() | rand) : 'Free' }}</span></div>
            <div class="sum total"><span>Total</span><span>{{ cart.total() | rand }}</span></div>
            <a routerLink="/checkout" class="btn btn-clay btn-block">Checkout <app-icon name="arrow" [size]="18" /></a>
            <button type="button" class="btn btn-ghost btn-block" (click)="close()">Keep shopping</button>
          </footer>
        } @else {
          <div class="empty">
            <div class="empty-art"><app-garment kind="tote" colour="#e3d5b8" /></div>
            <h3>Your bag is empty</h3>
            <p class="muted">Good news: everything costs R5 or less, so filling it won't hurt.</p>
            <a routerLink="/shop" class="btn">Start shopping</a>
          </div>
        }
      </aside>
    }
  `,
  styles: `
    .scrim { position: fixed; inset: 0; z-index: 70; background: rgba(28, 26, 23, 0.45); animation: fade 0.3s both; }
    @keyframes fade { from { opacity: 0; } }
    .drawer {
      position: fixed; inset: 0 0 0 auto; z-index: 71;
      display: flex; flex-direction: column;
      width: min(440px, 100vw); background: var(--paper);
      box-shadow: var(--shadow-lg);
      animation: slide 0.5s var(--ease) both;
    }
    @keyframes slide { from { transform: translateX(100%); } }
    .d-head { display: flex; align-items: center; justify-content: space-between; padding: 18px 22px; border-bottom: 1px solid var(--line); }
    .d-head h2 { font-size: 28px; }
    .d-head .muted { font-family: var(--font-body); font-size: 16px; }
    .ship { padding: 16px 22px; background: var(--cream); font-size: 14px; }
    .meter { height: 6px; margin-top: 10px; border-radius: 99px; background: var(--sand); overflow: hidden; }
    .meter span { display: block; height: 100%; background: var(--clay); border-radius: 99px; transition: width 0.6s var(--ease); }
    .lines { flex: 1; overflow-y: auto; margin: 0; padding: 8px 22px; list-style: none; }
    .line { display: flex; gap: 16px; padding: 16px 0; border-bottom: 1px solid var(--line); }
    .thumb { flex-shrink: 0; width: 92px; height: 115px; border-radius: 14px; overflow: hidden; background: var(--cream); }
    .thumb img { width: 100%; height: 100%; object-fit: cover; object-position: center 30%; }
    .info { flex: 1; display: grid; gap: 4px; align-content: start; }
    .top { display: flex; justify-content: space-between; gap: 12px; }
    .name { font-weight: 600; line-height: 1.3; }
    .small { font-size: 14px; }
    .bottom { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
    .qty { display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: 999px; background: var(--white); }
    .qty button { display: grid; place-items: center; width: 36px; height: 36px; border: 0; background: none; border-radius: 50%; }
    .qty button:disabled { opacity: 0.35; cursor: not-allowed; }
    .qty span { min-width: 24px; text-align: center; font-weight: 600; }
    .remove { border: 0; background: none; padding: 4px; font-size: 13px; color: var(--muted); text-decoration: underline; text-underline-offset: 3px; }
    .d-foot { display: grid; gap: 10px; padding: 18px 22px 22px; border-top: 1px solid var(--line); background: var(--white); }
    .sum { display: flex; justify-content: space-between; font-size: 15px; color: var(--ink-soft); }
    .sum.total { margin-bottom: 6px; font-size: 19px; font-weight: 700; color: var(--ink); }
    .empty { flex: 1; display: grid; place-content: center; justify-items: center; gap: 14px; padding: 32px; text-align: center; }
    .empty-art { width: 150px; height: 180px; }
    .empty h3 { font-size: 30px; }
  `,
})
export class CartDrawer {
  protected readonly cart = inject(CartService);
  protected readonly progress = computed(() => Math.min(100, (this.cart.subtotal() / 1000) * 100));

  protected close() {
    this.cart.drawerOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.close();
  }
}
