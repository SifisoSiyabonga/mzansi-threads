import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { ProductsService } from '../core/products.service';
import { Garment } from '../shared/garment';
import { ProductCard } from '../shared/product-card';

/** /wishlist */
@Component({
  selector: 'app-wishlist',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ProductCard],
  template: `
    <section class="container page">
      <span class="eyebrow">Saved for later</span>
      <h1 class="page-title">Wishlist</h1>
      @if (items().length) {
        <div class="grid">
          @for (p of items(); track p.id) { <app-product-card [product]="p" /> }
        </div>
      } @else {
        <div class="empty">
          <p class="muted">Nothing saved yet. Tap the heart on anything you love and it will wait for you here.</p>
          <a routerLink="/shop" class="btn">Browse the shop</a>
        </div>
      }
    </section>
  `,
  styles: `
    .page-title { margin: 8px 0 32px; }
    .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 28px 20px; }
    .empty { display: grid; justify-items: start; gap: 16px; max-width: 480px; }
    @media (max-width: 960px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 14px; } }
  `,
})
export class Wishlist {
  private readonly shop = inject(ProductsService);
  private readonly cart = inject(CartService);
  protected readonly items = computed(() => this.shop.products().filter((p) => this.cart.wishlist().includes(p.id)));
}

/** /help: delivery, returns, size guide and about the project. */
@Component({
  selector: 'app-help',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="container page narrow">
      <span class="eyebrow">Help</span>
      <h1 class="page-title">Good to know</h1>

      <article id="about">
        <h2>About us</h2>
        <p>Mzansi Threads is a South African clothing shop started by <strong>Sifiso Siyabonga</strong> in Pretoria.
          We sell clothes, shoes and bags for women and men, and nothing in the shop costs more than R5.</p>
        <ul>
          <li>Choose a colour and the photos change to that colour, so you know exactly what it looks like.</li>
          <li>Your bag and wishlist stay on your device, even if you close the page.</li>
          <li>Only you can see your orders, and you can follow each one from packed to delivered.</li>
          <li>You can add the shop to your phone or computer and open it like an app.</li>
        </ul>
      </article>

      <article id="delivery">
        <h2>Delivery</h2>
        <p>Delivery anywhere in South Africa costs R1.00, and it's free when you spend R10 or more.
          Follow your order under <a routerLink="/orders">My orders</a>.</p>
      </article>

      <article id="changes">
        <h2>Cancelling an order</h2>
        <p>Changed your mind? Open <a routerLink="/orders">My orders</a>, choose the order and cancel it yourself.
          You can do this until it has been packed.</p>
      </article>

      <article id="sizes">
        <h2>Size guide</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Size</th><th>Chest (cm)</th><th>Waist (cm)</th><th>Hips (cm)</th></tr></thead>
            <tbody>
              <tr><td>XS</td><td>80–84</td><td>62–66</td><td>86–90</td></tr>
              <tr><td>S</td><td>85–90</td><td>67–72</td><td>91–96</td></tr>
              <tr><td>M</td><td>91–97</td><td>73–79</td><td>97–103</td></tr>
              <tr><td>L</td><td>98–105</td><td>80–88</td><td>104–111</td></tr>
              <tr><td>XL</td><td>106–114</td><td>89–98</td><td>112–120</td></tr>
              <tr><td>XXL</td><td>115–124</td><td>99–109</td><td>121–130</td></tr>
            </tbody>
          </table>
        </div>
        <p class="muted">Shoes use South African (UK) sizes 3 to 12. If you're between sizes, size up.</p>
      </article>

      <article id="photos">
        <h2>Photo credits</h2>
        <p>Our product photos were taken by these photographers and shared on
          <a href="https://www.pexels.com" target="_blank" rel="noopener">Pexels</a>. Thank you.</p>
        <p class="credits">
          @for (c of credits(); track c.by; let last = $last) {
            <a [href]="c.url" target="_blank" rel="noopener">{{ c.by }}</a>{{ last ? '.' : ', ' }}
          }
        </p>
      </article>
    </section>
  `,
  styles: `
    .credits { margin-top: 14px; }
    .narrow { max-width: 760px; }
    .page-title { margin: 8px 0 24px; }
    article { padding: 32px 0; border-bottom: 1px solid var(--line); scroll-margin-top: calc(var(--header-h) + 16px); }
    article:last-child { border: 0; }
    h2 { font-size: 32px; margin-bottom: 14px; }
    p, li { font-size: 17px; color: var(--ink-soft); }
    ul { display: grid; gap: 8px; margin: 16px 0; padding-left: 20px; }
    a { color: var(--clay); text-decoration: underline; text-underline-offset: 3px; }
    .note { padding: 14px 18px; border-radius: var(--radius-sm); background: var(--olive-soft); color: var(--olive); font-weight: 500; }
    .table-wrap { overflow-x: auto; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 15px; }
    th, td { padding: 12px 14px; text-align: left; border-bottom: 1px solid var(--line); }
    th { font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
    td:first-child { font-weight: 700; }
  `,
})
export class Help {
  private readonly shop = inject(ProductsService);
  /** Every photographer once, linked to one of their photos. */
  protected readonly credits = computed(() => {
    const map = new Map<string, { by: string; url: string }>();
    for (const p of this.shop.products()) {
      for (const c of [p.credit, ...p.colours.map((x) => x.credit)]) if (c && !map.has(c.by)) map.set(c.by, c);
    }
    return [...map.values()].sort((a, b) => a.by.localeCompare(b.by));
  });
}

/** Any unknown address. */
@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Garment],
  template: `
    <section class="container page nf">
      <div class="art"><app-garment kind="socks" colour="#D9A441" /></div>
      <div>
        <span class="eyebrow">Error 404</span>
        <h1 class="page-title">Lost a sock?</h1>
        <p class="muted">This page doesn't exist, but the rest of the shop does.</p>
        <a routerLink="/" class="btn">Back to the home page</a>
      </div>
    </section>
  `,
  styles: `
    .nf { display: grid; grid-template-columns: 260px 1fr; gap: 48px; align-items: center; }
    .art { width: 100%; aspect-ratio: 5 / 6; transform: rotate(-12deg); }
    .page-title { margin: 8px 0 12px; }
    p { margin-bottom: 24px; }
    @media (max-width: 600px) { .nf { grid-template-columns: 1fr; } .art { width: 160px; } }
  `,
})
export class NotFound {}
