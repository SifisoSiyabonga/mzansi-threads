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
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 28px 20px; }
    .empty { display: grid; justify-items: start; gap: 16px; max-width: 480px; }
    @media (max-width: 960px) { .grid { grid-template-columns: repeat(2, 1fr); gap: 24px 14px; } }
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
        <h2>About this project</h2>
        <p>Mzansi Threads is a portfolio project by <strong>Sifiso Siyabonga</strong>, a Computer Systems Engineering student in Pretoria.
          It is a complete online shop built with <strong>Angular</strong> (standalone components and signals) and <strong>Firebase</strong>
          (Authentication, Cloud Firestore with security rules, and Hosting).</p>
        <ul>
          <li>Products load live from Firestore. When the admin changes one, every open page updates instantly.</li>
          <li>The bag and wishlist are saved on your device. Accounts, orders and order tracking are saved in Firestore.</li>
          <li>Every piece has real photos from several angles (front, back, side), with a swipeable, zoomable gallery.</li>
          <li>Security rules make sure customers only ever see their own orders, nobody can change prices except the admin,
            and no item can cost more than R5.</li>
          <li>It installs as an app on phones and computers.</li>
        </ul>
        <p class="note">Checkout is a demo: no payment is taken and nothing is shipped.</p>
      </article>

      <article id="photos">
        <h2>Photo credits</h2>
        <p>All product photos are real photographs from <a href="https://www.pexels.com" target="_blank" rel="noopener">Pexels</a>,
          free to use under the Pexels licence. Thank you to the photographers:</p>
        <ul>
          @for (c of credits(); track c.by) {
            <li><a [href]="c.url" target="_blank" rel="noopener">{{ c.by }}</a>: {{ c.items }}</li>
          }
        </ul>
      </article>

      <article id="delivery">
        <h2>Delivery</h2>
        <p>Delivery anywhere in South Africa costs R1.00, and it's free when you spend R10 or more.
          Orders are packed within 1 working day and usually arrive in 2 to 4 working days in main centres.</p>
      </article>

      <article id="returns">
        <h2>Returns</h2>
        <p>Changed your mind? You have 30 days to return anything unworn with its tags. You can cancel an order yourself
          from <a routerLink="/orders">My orders</a> until it has been packed.</p>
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
            </tbody>
          </table>
        </div>
        <p class="muted">Shoes use South African (UK) sizes 4 to 10. If you're between sizes, size up.</p>
      </article>
    </section>
  `,
  styles: `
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
  /** One line per photographer, with the pieces they shot. */
  protected readonly credits = computed(() => {
    const map = new Map<string, { by: string; url: string; items: string[] }>();
    for (const p of this.shop.products()) {
      if (!p.credit) continue;
      const c = map.get(p.credit.by) ?? { by: p.credit.by, url: p.credit.url, items: [] };
      c.items.push(p.name);
      map.set(p.credit.by, c);
    }
    return [...map.values()].map((c) => ({ ...c, items: c.items.join(', ') }));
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
