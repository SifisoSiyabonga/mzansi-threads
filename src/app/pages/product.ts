import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { ProductsService } from '../core/products.service';
import { photosFor } from '../core/colours';
import { smallPhoto } from '../core/models';
import { ProductCard } from '../shared/product-card';
import { Icon, RandPipe, ToastService } from '../shared/ui';

@Component({
  selector: 'app-product',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ProductCard, Icon, RandPipe],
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
            <div class="thumbs" role="tablist" aria-label="Photos">
              @for (ph of photos(); track ph.src; let i = $index) {
                <button type="button" role="tab" class="thumb" [class.active]="i === view()" (click)="show(i)"
                        [attr.aria-selected]="i === view()" [attr.aria-label]="ph.view + ' view'">
                  <img [src]="small(ph.src)" alt="" loading="lazy" />
                  <span>{{ ph.view }}</span>
                </button>
              }
            </div>

            <div class="stage" (keydown.arrowleft)="step(-1)" (keydown.arrowright)="step(1)" tabindex="0"
                 aria-roledescription="carousel" [attr.aria-label]="p.name + ' photos'">
              <div class="track" #track (scroll)="onScroll(track)">
                @for (ph of photos(); track ph.src; let i = $index) {
                  <figure class="slide" [class.zoom]="zoom() && i === view()" (click)="toggleZoom($event)"
                          (mousemove)="pan($event)" [style.--zx]="zx()" [style.--zy]="zy()">
                    <img [src]="ph.src" [alt]="p.name + ', ' + ph.view + ' view'" [attr.loading]="i ? 'lazy' : 'eager'" />
                  </figure>
                }
              </div>
              @if (p.badge) { <span class="badge" [class.clay]="p.badge === 'Sale'" [class.olive]="p.badge === 'New'">{{ p.badge }}</span> }
              <span class="view-label">{{ photos()[view()]?.view }} · {{ view() + 1 }}/{{ photos().length }}</span>
              @if (photos().length > 1) {
                <button type="button" class="nav prev" (click)="step(-1)" aria-label="Previous photo"><app-icon name="back" [size]="20" /></button>
                <button type="button" class="nav next" (click)="step(1)" aria-label="Next photo"><app-icon name="arrow" [size]="20" /></button>
              }
              <span class="hint">{{ zoom() ? 'Click to zoom out' : 'Click to zoom' }}</span>
            </div>
            @if (credit(); as c) {
              <p class="credit">Photos: <a [href]="c.url" target="_blank" rel="noopener">{{ c.by }}</a> on Pexels</p>
            }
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
              <div class="colour-pics" role="group" aria-label="Choose a colour">
                @for (c of p.colours; track c.name; let i = $index) {
                  <button type="button" class="cp" [class.active]="i === picked()" (click)="pick(i)"
                          [attr.aria-label]="c.name" [attr.aria-pressed]="i === picked()">
                    <img [src]="small(photosOf(p, c)[0]?.src || '')" alt="" />
                    <span><i [style.background]="c.hex"></i>{{ c.name }}</span>
                  </button>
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
              <li><app-icon name="refresh" [size]="20" /> Cancel any time before your order is packed</li>
            </ul>

            <details open>
              <summary>Details</summary>
              <ul class="details">
                @for (d of p.details; track d) { <li>{{ d }}</li> }
              </ul>
            </details>
            <details>
              <summary>Delivery</summary>
              <p class="muted">Delivery is R1.00 anywhere in South Africa, or free when your bag reaches R10. You can follow every order under My orders.</p>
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
    .gallery { position: sticky; top: calc(var(--header-h) + 20px); display: grid; grid-template-columns: 84px 1fr; gap: 14px; align-items: start; }
    .thumbs { display: grid; gap: 10px; }
    .thumb { position: relative; padding: 0; aspect-ratio: 4 / 5; border: 2px solid transparent; border-radius: 12px; overflow: hidden; background: var(--cream); transition: border-color 0.2s, opacity 0.2s; opacity: 0.7; }
    .thumb img { width: 100%; height: 100%; object-fit: cover; object-position: center 30%; }
    .thumb span { position: absolute; left: 0; right: 0; bottom: 0; padding: 2px 0; background: rgba(251, 248, 243, 0.88); font-size: 10px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
    .thumb:hover { opacity: 1; }
    .thumb.active { border-color: var(--ink); opacity: 1; }
    .stage { position: relative; border-radius: var(--radius-lg); overflow: hidden; background: var(--cream); outline-offset: 4px; }
    .track { display: flex; aspect-ratio: 4 / 5; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
    .track::-webkit-scrollbar { display: none; }
    .slide { flex: 0 0 100%; margin: 0; scroll-snap-align: center; overflow: hidden; cursor: zoom-in; }
    .slide img { width: 100%; height: 100%; object-fit: cover; object-position: center 30%; transition: transform 0.5s var(--ease); }
    .slide.zoom { cursor: zoom-out; }
    .slide.zoom img { transform: scale(2); transform-origin: var(--zx, 50%) var(--zy, 50%); transition: transform 0.35s var(--ease); }
    .stage .badge { position: absolute; top: 18px; left: 18px; }
    .view-label { position: absolute; left: 16px; bottom: 16px; padding: 6px 12px; border-radius: 999px; background: rgba(251, 248, 243, 0.92); font-size: 13px; font-weight: 600; }
    .hint { position: absolute; right: 16px; bottom: 16px; padding: 6px 12px; border-radius: 999px; background: rgba(28, 26, 23, 0.55); color: var(--white); font-size: 12px; }
    .nav { position: absolute; top: 50%; transform: translateY(-50%); display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: rgba(251, 248, 243, 0.92); box-shadow: var(--shadow-sm); transition: transform 0.2s; }
    .nav:hover { transform: translateY(-50%) scale(1.08); }
    .prev { left: 14px; } .next { right: 14px; }
    .credit { grid-column: 2; font-size: 12px; color: var(--muted); }
    .credit a { text-decoration: underline; }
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
    .colour-pics { display: flex; flex-wrap: wrap; gap: 10px; }
    .cp { width: 86px; padding: 0 0 6px; border: 1.5px solid var(--line); border-radius: 14px; background: var(--white); overflow: hidden; transition: border-color 0.2s, box-shadow 0.2s; }
    .cp:hover { border-color: var(--muted); }
    .cp.active { border-color: var(--ink); box-shadow: 0 0 0 1px var(--ink); }
    .cp img { width: 100%; aspect-ratio: 1; object-fit: cover; object-position: center 30%; background: var(--cream); }
    .cp span { display: flex; align-items: center; justify-content: center; gap: 5px; padding: 6px 4px 0; font-size: 12px; font-weight: 600; line-height: 1.2; }
    .cp i { flex-shrink: 0; width: 10px; height: 10px; border-radius: 50%; border: 1px solid rgba(28, 26, 23, 0.25); }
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
    .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 28px 20px; }
    .missing { display: grid; justify-items: start; gap: 16px; padding: 64px 0; }
    @media (max-width: 960px) {
      .pdp { grid-template-columns: 1fr; gap: 32px; }
      .gallery { position: static; grid-template-columns: 1fr; }
      .thumbs { order: 2; grid-template-columns: repeat(auto-fill, 64px); }
      .credit { grid-column: 1; }
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 14px; }
    }
    @media (max-width: 600px) {
      .hint, .nav { display: none; }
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
  protected readonly view = signal(0);
  protected readonly zx = signal('50%');
  protected readonly zy = signal('50%');
  private readonly trackEl = viewChild<ElementRef<HTMLElement>>('track');
  protected readonly sizeError = signal(false);

  protected readonly colour = computed(() => this.product()!.colours[this.picked()] ?? this.product()!.colours[0]);
  /** The photos of the chosen colour. */
  protected readonly photos = computed(() => { const p = this.product(); return p ? photosFor(p, p.colours[this.picked()]) : []; });
  protected readonly credit = computed(() => this.colour().credit ?? this.product()?.credit ?? null);
  protected readonly onSale = computed(() => (this.product()?.was ?? 0) > (this.product()?.price ?? 0));
  protected readonly wished = computed(() => this.cart.wishlist().includes(this.id()));
  protected readonly related = computed(() => {
    const p = this.product();
    if (!p) return [];
    return this.shop.products().filter((x) => x.id !== p.id && x.category === p.category)
      .concat(this.shop.products().filter((x) => x.id !== p.id && x.category !== p.category && x.featured))
      .slice(0, 4);
  });

  protected small = smallPhoto;
  protected photosOf = photosFor;

  constructor() {
    const title = inject(Title);
    effect(() => {
      const p = this.product();
      if (p) title.setTitle(`${p.name} · Mzansi Threads`);
    });
    // Open on the colour that was clicked in the shop, and start fresh when moving to another product.
    // Only a new product or link resets the page: a live price change must not undo someone's choices.
    const ready = computed(() => this.product()?.id ?? '');
    effect(() => {
      if (!ready()) return;
      const wanted = this.colourParam();
      untracked(() => {
        const p = this.product()!;
        this.size.set(p.sizes.length === 1 ? p.sizes[0] : null);
        this.sizeError.set(false);
        this.qty.set(1);
        this.pick(Math.max(0, p.colours.findIndex((c) => c.name === wanted)));
      });
    });
  }

  /** Choose a colour: the gallery switches to that colour's photos. */
  protected pick(i: number) {
    this.picked.set(i);
    this.view.set(0);
    this.zoom.set(false);
    this.trackEl()?.nativeElement.scrollTo({ left: 0 });
  }

  /** Show photo i (thumbnail click, arrows, keyboard). */
  protected show(i: number) {
    const count = this.photos().length;
    if (!count) return;
    const next = (i + count) % count;
    this.zoom.set(false);
    this.view.set(next);
    const el = this.trackEl()?.nativeElement;
    el?.scrollTo({ left: el.clientWidth * next, behavior: 'smooth' });
  }

  protected step(d: number) {
    this.show(this.view() + d);
  }

  /** Swiping on a phone moves the track: keep the thumbnails in step. */
  protected onScroll(el: HTMLElement) {
    const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
    if (i !== this.view()) { this.view.set(i); this.zoom.set(false); }
  }

  protected toggleZoom(e: MouseEvent) {
    this.pan(e);
    this.zoom.set(!this.zoom());
  }

  protected pan(e: MouseEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.zx.set(((e.clientX - r.left) / r.width) * 100 + '%');
    this.zy.set(((e.clientY - r.top) / r.height) * 100 + '%');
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
    this.toast.show(`${p.name} (${this.colour().name}) added to your bag`);
    this.cart.drawerOpen.set(true);
  }
}
