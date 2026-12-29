import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { ProductsService } from '../core/products.service';
import { Garment, tint } from '../shared/garment';
import { ProductCard } from '../shared/product-card';
import { Icon, RandPipe, ToastService } from '../shared/ui';

@Component({
  selector: 'app-product',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Garment, ProductCard, Icon, RandPipe],
  template: `
    <section class="container page">
      @if (product(); as p) {
        <nav class="crumbs" aria-label="Breadcrumb">
          <a routerLink="/">Home</a><span>/</span>
          <a routerLink="/shop" [queryParams]="{ category: p.category }">{{ p.category }}</a><span>/</span>
          <span aria-current="page">{{ p.name }}</span>
        </nav>

        <div class="pdp">
          <div class="gallery">
            <div class="stage" [style.background]="bg()">
              <div class="stage-art" [class.zoom]="zoom()" (click)="zoom.set(!zoom())">
                <app-garment [kind]="p.kind" [colour]="colour().hex" [label]="p.name + ' in ' + colour().name" />
              </div>
              @if (p.badge) { <span class="badge" [class.clay]="p.badge === 'Sale'" [class.olive]="p.badge === 'New'">{{ p.badge }}</span> }
              <span class="hint muted">Tap to {{ zoom() ? 'zoom out' : 'zoom in' }}</span>
            </div>
            <div class="thumbs" role="group" aria-label="Colours">
              @for (c of p.colours; track c.name; let i = $index) {
                <button type="button" class="thumb" [class.active]="i === picked()" [style.background]="tintOf(c.hex)"
                        (click)="picked.set(i)" [attr.aria-label]="c.name" [attr.aria-pressed]="i === picked()">
                  <app-garment [kind]="p.kind" [colour]="c.hex" />
                </button>
              }
            </div>
          </div>

          <div class="buy">
            <span class="eyebrow">{{ p.category }}</span>
            <h1>{{ p.name }}</h1>
            <div class="price">
              <strong [class.sale]="onSale()">{{ p.price | rand }}</strong>
              @if (onSale()) {
                <s>{{ p.was | rand }}</s>
                <span class="badge clay">Save {{ (p.was! - p.price) | rand }}</span>
              }
            </div>
            <p class="desc">{{ p.description }}</p>

            <div class="opt">
              <div class="opt-head"><span>Colour</span><strong>{{ colour().name }}</strong></div>
              <div class="swatches">
                @for (c of p.colours; track c.name; let i = $index) {
                  <button type="button" class="sw" [style.background]="c.hex" [class.active]="i === picked()"
                          (click)="picked.set(i)" [attr.aria-label]="c.name" [attr.aria-pressed]="i === picked()"></button>
                }
              </div>
            </div>

            <div class="opt">
              <div class="opt-head">
                <span>Size</span>
                <a routerLink="/help" fragment="sizes" class="guide">Size guide</a>
              </div>
              <div class="sizes" role="group" aria-label="Size">
                @for (s of p.sizes; track s) {
                  <button type="button" class="size" [class.active]="size() === s" (click)="size.set(s); sizeError.set(false)" [attr.aria-pressed]="size() === s">{{ s }}</button>
                }
              </div>
              @if (sizeError()) { <p class="form-error" role="alert">Please choose a size first.</p> }
            </div>

            <div class="add-row">
              <div class="qty">
                <button type="button" (click)="qty.set(qty() - 1)" [disabled]="qty() <= 1" aria-label="One less"><app-icon name="minus" [size]="16" /></button>
                <span aria-live="polite">{{ qty() }}</span>
                <button type="button" (click)="qty.set(qty() + 1)" [disabled]="qty() >= 10" aria-label="One more"><app-icon name="plus" [size]="16" /></button>
              </div>
              <button type="button" class="btn btn-clay add" (click)="add()">
                <app-icon name="bag" [size]="18" /> Add to bag · {{ p.price * qty() | rand }}
              </button>
              <button type="button" class="icon-btn wish" [class.on]="wished()" (click)="cart.toggleWish(p.id)"
                      [attr.aria-label]="wished() ? 'Remove from wishlist' : 'Save to wishlist'" [attr.aria-pressed]="wished()">
                <app-icon name="heart" [filled]="wished()" />
              </button>
            </div>

            <ul class="assure">
              <li><app-icon name="truck" [size]="20" /> {{ p.price * qty() >= 1000 ? 'Free delivery on this order' : 'Free delivery from R10, otherwise R1.00' }}</li>
              <li><app-icon name="refresh" [size]="20" /> 30-day easy returns</li>
            </ul>

            <details open>
              <summary>Details & care</summary>
              <ul class="details">
                @for (d of p.details; track d) { <li>{{ d }}</li> }
              </ul>
            </details>
            <details>
              <summary>Delivery</summary>
              <p class="muted">Orders are packed within 1 working day and arrive in 2 to 4 working days in main centres. This is a demo shop, so nothing is really shipped.</p>
            </details>
          </div>
        </div>

        @if (related().length) {
          <section class="related">
            <h2>You may also <em>like</em></h2>
            <div class="grid">
              @for (r of related(); track r.id) { <app-product-card [product]="r" /> }
            </div>
          </section>
        }
      } @else if (shop.loading()) {
        <div class="pdp"><div class="skeleton" style="aspect-ratio:1"></div><div class="skeleton" style="height:420px"></div></div>
      } @else {
        <div class="missing">
          <h1 class="page-title">We couldn't find that piece</h1>
          <p class="muted">It may have sold out or been removed.</p>
          <a routerLink="/shop" class="btn">Back to the shop</a>
        </div>
      }
    </section>
  `,
  styles: `
    .crumbs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; font-size: 14px; color: var(--muted); }
    .crumbs a:hover { color: var(--ink); text-decoration: underline; }
    .pdp { display: grid; grid-template-columns: 1.1fr 1fr; gap: 56px; align-items: start; }
    .gallery { position: sticky; top: calc(var(--header-h) + 20px); display: grid; gap: 14px; }
    .stage { position: relative; display: grid; place-items: center; aspect-ratio: 1 / 1.05; border-radius: var(--radius-lg); overflow: hidden; transition: background 0.6s var(--ease); }
    .stage-art { width: 62%; height: 74%; cursor: zoom-in; transition: transform 0.6s var(--ease); filter: drop-shadow(0 30px 26px rgba(28, 26, 23, 0.16)); animation: rise 0.8s var(--ease) both; }
    .stage-art.zoom { transform: scale(1.45); cursor: zoom-out; }
    .stage .badge { position: absolute; top: 18px; left: 18px; }
    .hint { position: absolute; bottom: 14px; right: 18px; font-size: 12px; }
    .thumbs { display: flex; gap: 10px; }
    .thumb { width: 84px; height: 96px; padding: 10px; border: 2px solid transparent; border-radius: 14px; transition: border-color 0.2s; }
    .thumb.active { border-color: var(--ink); }

    .buy { display: grid; gap: 22px; }
    h1 { font-size: clamp(38px, 4.6vw, 58px); }
    .price { display: flex; align-items: center; gap: 12px; }
    .price strong { font-family: var(--font-display); font-size: 34px; font-weight: 500; }
    .price strong.sale { color: var(--clay); }
    .price s { color: var(--muted); font-size: 18px; }
    .desc { font-size: 17px; color: var(--ink-soft); max-width: 520px; }
    .opt { display: grid; gap: 12px; }
    .opt-head { display: flex; justify-content: space-between; align-items: baseline; font-size: 14px; }
    .opt-head span { font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; font-size: 12px; }
    .guide { text-decoration: underline; text-underline-offset: 3px; color: var(--muted); }
    .swatches { display: flex; gap: 12px; }
    .sw { width: 36px; height: 36px; padding: 0; border: 1px solid rgba(28, 26, 23, 0.15); border-radius: 50%; box-shadow: 0 0 0 3px var(--paper); transition: transform 0.2s, box-shadow 0.2s; }
    .sw:hover { transform: scale(1.08); }
    .sw.active { box-shadow: 0 0 0 3px var(--paper), 0 0 0 5px var(--ink); }
    .sizes { display: flex; flex-wrap: wrap; gap: 8px; }
    .size { min-width: 58px; height: 48px; padding: 0 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--white); font-weight: 600; transition: all 0.2s; }
    .size:hover { border-color: var(--ink); }
    .size.active { background: var(--ink); border-color: var(--ink); color: var(--paper); }
    .add-row { display: flex; gap: 10px; align-items: center; }
    .qty { display: inline-flex; align-items: center; height: 52px; border: 1px solid var(--line); border-radius: 999px; background: var(--white); }
    .qty button { display: grid; place-items: center; width: 44px; height: 44px; border: 0; background: none; border-radius: 50%; }
    .qty button:disabled { opacity: 0.35; cursor: not-allowed; }
    .qty span { min-width: 26px; text-align: center; font-weight: 700; }
    .add { flex: 1; min-height: 52px; }
    .wish { width: 52px; height: 52px; border: 1px solid var(--line); background: var(--white); }
    .wish.on { color: var(--clay); }
    .assure { display: grid; gap: 10px; margin: 0; padding: 18px 20px; list-style: none; border-radius: var(--radius); background: var(--cream); font-size: 14px; }
    .assure li { display: flex; align-items: center; gap: 12px; }
    details { border-top: 1px solid var(--line); padding: 16px 0 4px; }
    summary { cursor: pointer; font-weight: 700; list-style: none; display: flex; justify-content: space-between; }
    summary::after { content: '+'; font-size: 22px; line-height: 1; }
    details[open] summary::after { content: '–'; }
    details p, .details { margin-top: 12px; }
    .details { padding-left: 18px; color: var(--ink-soft); }
    .related { padding-top: 96px; }
    .related h2 { margin-bottom: 28px; font-size: clamp(32px, 4vw, 48px); }
    .related h2 em { font-style: italic; font-weight: 400; color: var(--clay); }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 28px 20px; }
    .missing { display: grid; justify-items: start; gap: 16px; padding: 64px 0; }
    @media (max-width: 960px) {
      .pdp { grid-template-columns: 1fr; gap: 32px; }
      .gallery { position: static; }
      .grid { grid-template-columns: repeat(2, 1fr); gap: 24px 14px; }
    }
    @media (max-width: 600px) {
      .thumb { width: 68px; height: 80px; }
      .add-row { flex-wrap: wrap; }
      .add { order: 3; flex-basis: 100%; }
      .qty { flex: 1; justify-content: space-between; }
    }
  `,
})
export class ProductPage {
  protected readonly shop = inject(ProductsService);
  protected readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);

  /** From the address: /product/:id?colour=Name */
  readonly id = input.required<string>();
  readonly colourParam = input<string | undefined>(undefined, { alias: 'colour' });

  protected readonly product = computed(() => this.shop.byId(this.id()));
  protected readonly picked = signal(0);
  protected readonly size = signal<string | null>(null);
  protected readonly qty = signal(1);
  protected readonly zoom = signal(false);
  protected readonly sizeError = signal(false);

  protected readonly colour = computed(() => this.product()!.colours[this.picked()] ?? this.product()!.colours[0]);
  protected readonly bg = computed(() => tint(this.colour().hex));
  protected readonly onSale = computed(() => (this.product()?.was ?? 0) > (this.product()?.price ?? 0));
  protected readonly wished = computed(() => this.cart.wishlist().includes(this.id()));
  protected readonly related = computed(() => {
    const p = this.product();
    if (!p) return [];
    return this.shop.products().filter((x) => x.id !== p.id && x.category === p.category)
      .concat(this.shop.products().filter((x) => x.id !== p.id && x.category !== p.category && x.featured))
      .slice(0, 4);
  });

  protected tintOf = tint;

  constructor() {
    const title = inject(Title);
    effect(() => {
      const p = this.product();
      if (p) title.setTitle(`${p.name} · Siya Threads`);
    });
    // Open on the colour that was clicked in the shop, and start fresh when moving to another product.
    effect(() => {
      const p = this.product();
      if (!p) return;
      const i = p.colours.findIndex((c) => c.name === this.colourParam());
      this.picked.set(Math.max(0, i));
      this.size.set(p.sizes.length === 1 ? p.sizes[0] : null);
      this.qty.set(1);
      this.zoom.set(false);
    });
  }

  protected add() {
    const p = this.product();
    const size = this.size();
    if (!p) return;
    if (!size) {
      this.sizeError.set(true);
      return;
    }
    this.cart.add(p, this.colour(), size, this.qty());
    this.toast.show(`${p.name} added to your bag`);
    this.cart.drawerOpen.set(true);
  }
}
