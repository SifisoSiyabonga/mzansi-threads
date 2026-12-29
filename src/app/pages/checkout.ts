import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { Address, PROVINCES } from '../core/models';
import { OrdersService } from '../core/orders.service';
import { Garment, tint } from '../shared/garment';
import { Icon, RandPipe } from '../shared/ui';

const ADDRESS_KEY = 'siya-address';

@Component({
  selector: 'app-checkout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Garment, Icon, RandPipe],
  template: `
    <section class="container page">
      <a routerLink="/shop" class="back"><app-icon name="back" [size]="18" /> Keep shopping</a>
      <h1 class="page-title">Checkout</h1>

      @if (!cart.lines().length) {
        <div class="empty">
          <p class="muted">Your bag is empty, so there's nothing to check out yet.</p>
          <a routerLink="/shop" class="btn">Go to the shop</a>
        </div>
      } @else {
        <div class="layout">
          <form #f="ngForm" class="form" (ngSubmit)="place(f.valid)" novalidate>
            <div class="step">
              <h2><span>1</span> Contact</h2>
              <p class="muted">Signed in as <strong>{{ auth.user()?.email }}</strong></p>
            </div>

            <div class="step">
              <h2><span>2</span> Delivery address</h2>
              <div class="grid2">
                <div class="field span2"><label for="fullName">Full name</label>
                  <input id="fullName" name="fullName" class="input" [(ngModel)]="a.fullName" required maxlength="80" autocomplete="name" /></div>
                <div class="field span2"><label for="phone">Phone number</label>
                  <input id="phone" name="phone" class="input" type="tel" [(ngModel)]="a.phone" required pattern="^[0-9 +]{9,15}$" autocomplete="tel" placeholder="e.g. 071 234 5678" /></div>
                <div class="field span2"><label for="street">Street address</label>
                  <input id="street" name="street" class="input" [(ngModel)]="a.street" required maxlength="120" autocomplete="address-line1" /></div>
                <div class="field"><label for="suburb">Suburb</label>
                  <input id="suburb" name="suburb" class="input" [(ngModel)]="a.suburb" required maxlength="60" autocomplete="address-line2" /></div>
                <div class="field"><label for="city">City or town</label>
                  <input id="city" name="city" class="input" [(ngModel)]="a.city" required maxlength="60" autocomplete="address-level2" /></div>
                <div class="field"><label for="province">Province</label>
                  <select id="province" name="province" class="select" [(ngModel)]="a.province" required autocomplete="address-level1">
                    <option value="" disabled>Choose…</option>
                    @for (p of provinces; track p) { <option [value]="p">{{ p }}</option> }
                  </select></div>
                <div class="field"><label for="postalCode">Postal code</label>
                  <input id="postalCode" name="postalCode" class="input" [(ngModel)]="a.postalCode" required pattern="^[0-9]{4}$" inputmode="numeric" autocomplete="postal-code" placeholder="0001" /></div>
              </div>
            </div>

            <div class="step">
              <h2><span>3</span> Payment</h2>
              <div class="demo-pay">
                <app-icon name="check" />
                <div>
                  <strong>Demo checkout: no payment needed</strong>
                  <p class="muted">This shop is a portfolio project, so placing an order never charges you. A real store would connect a payment provider like PayFast here.</p>
                </div>
              </div>
            </div>

            @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
            <button class="btn btn-clay btn-block big" type="submit" [disabled]="busy()">
              {{ busy() ? 'Placing your order…' : 'Place order · ' + (cart.total() | rand) }}
            </button>
          </form>

          <aside class="summary">
            <h2>Order summary</h2>
            <ul>
              @for (l of cart.lines(); track l.productId + l.colour.name + l.size) {
                <li>
                  <div class="thumb" [style.background]="bg(l.colour.hex)">
                    <app-garment [kind]="l.kind" [colour]="l.colour.hex" />
                    <span class="q">{{ l.qty }}</span>
                  </div>
                  <div class="li-info"><strong>{{ l.name }}</strong><span class="muted">{{ l.colour.name }} · {{ l.size }}</span></div>
                  <span>{{ l.price * l.qty | rand }}</span>
                </li>
              }
            </ul>
            <div class="row"><span>Subtotal</span><span>{{ cart.subtotal() | rand }}</span></div>
            <div class="row"><span>Delivery</span><span>{{ cart.shipping() ? (cart.shipping() | rand) : 'Free' }}</span></div>
            <div class="row total"><span>Total</span><span>{{ cart.total() | rand }}</span></div>
          </aside>
        </div>
      }
    </section>
  `,
  styles: `
    .back { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 14px; font-weight: 600; color: var(--muted); }
    .back:hover { color: var(--ink); }
    .page-title { margin-bottom: 32px; }
    .empty { display: grid; justify-items: start; gap: 16px; }
    .layout { display: grid; grid-template-columns: 1.3fr 1fr; gap: 48px; align-items: start; }
    .form { display: grid; gap: 22px; }
    .step { display: grid; gap: 14px; padding: 26px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--white); }
    .step h2 { display: flex; align-items: center; gap: 12px; font-size: 26px; }
    .step h2 span { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--ink); color: var(--paper); font-family: var(--font-body); font-size: 14px; font-weight: 700; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .span2 { grid-column: span 2; }
    .demo-pay { display: flex; gap: 14px; padding: 16px 18px; border-radius: var(--radius-sm); background: var(--olive-soft); color: var(--olive); }
    .demo-pay strong { color: var(--ink); }
    .demo-pay p { font-size: 14px; margin-top: 4px; }
    .big { min-height: 58px; font-size: 17px; }
    .summary { position: sticky; top: calc(var(--header-h) + 20px); display: grid; gap: 14px; padding: 26px; border-radius: var(--radius); background: var(--cream); }
    .summary h2 { font-size: 26px; }
    .summary ul { display: grid; gap: 14px; margin: 0 0 6px; padding: 0 0 18px; list-style: none; border-bottom: 1px solid var(--sand); }
    .summary li { display: flex; align-items: center; gap: 14px; }
    .thumb { position: relative; flex-shrink: 0; width: 64px; height: 76px; padding: 8px; border-radius: 12px; }
    .q { position: absolute; top: -6px; right: -6px; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--ink); color: var(--paper); font-size: 12px; font-weight: 700; }
    .li-info { flex: 1; display: grid; font-size: 14px; }
    .row { display: flex; justify-content: space-between; color: var(--ink-soft); }
    .row.total { padding-top: 10px; border-top: 1px solid var(--sand); font-size: 20px; font-weight: 700; color: var(--ink); }
    @media (max-width: 960px) {
      .layout { grid-template-columns: 1fr; }
      .summary { position: static; order: -1; }
    }
    @media (max-width: 600px) {
      .grid2 { grid-template-columns: 1fr; }
      .span2 { grid-column: auto; }
      .step { padding: 20px; }
    }
  `,
})
export class Checkout {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  private readonly orders = inject(OrdersService);
  private readonly router = inject(Router);

  protected readonly provinces = PROVINCES;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected bg = tint;

  // Remembers the last address on this device to save typing next time.
  protected a: Address = (() => {
    try {
      return { ...this.blank(), ...JSON.parse(localStorage.getItem(ADDRESS_KEY) || '{}') };
    } catch {
      return this.blank();
    }
  })();

  private blank(): Address {
    return { fullName: this.auth.profile()?.name ?? '', phone: '', street: '', suburb: '', city: '', province: '', postalCode: '' };
  }

  protected async place(valid: boolean | null) {
    this.error.set('');
    if (!valid) {
      this.error.set('Please check the delivery details: every field is needed, with a 4-digit postal code.');
      return;
    }
    this.busy.set(true);
    try {
      const address: Address = Object.fromEntries(
        Object.entries(this.a).map(([k, v]) => [k, String(v).trim()]),
      ) as unknown as Address;
      localStorage.setItem(ADDRESS_KEY, JSON.stringify(address));
      const id = await this.orders.place(address);
      this.router.navigate(['/orders', id], { queryParams: { placed: 1 } });
    } catch (err) {
      this.error.set((err as Error).message?.includes('permission')
        ? 'We couldn’t place this order. Please refresh the page and try again.'
        : (err as Error).message || 'Something went wrong. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }
}
