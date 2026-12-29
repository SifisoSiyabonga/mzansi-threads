import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductsService } from '../core/products.service';
import { CATEGORIES, smallPhoto } from '../core/models';
import { ProductCard } from '../shared/product-card';
import { Icon, RandPipe } from '../shared/ui';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ProductCard, Icon, RandPipe],
  template: `
    <!-- Hero -->
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy rise">
          <span class="eyebrow"><span class="pulse"></span> New drop · Summer '27</span>
          <h1>Good clothes.<br /><em>Tiny</em> prices.</h1>
          <p class="lede">Soft tees, sturdy jackets and easy dresses, designed for South African days.
            <strong>Every single item costs R5 or less.</strong></p>
          <div class="hero-cta">
            <a routerLink="/shop" class="btn btn-clay">Shop the collection <app-icon name="arrow" [size]="18" /></a>
            <a routerLink="/shop" [queryParams]="{ sale: 1 }" class="btn btn-ghost">See the sale</a>
          </div>
          <dl class="stats">
            <div><dt>R5</dt><dd>Highest price in store</dd></div>
            <div><dt>{{ count() || 10 }}</dt><dd>Pieces this season</dd></div>
            <div><dt>R10</dt><dd>Free delivery from</dd></div>
          </dl>
        </div>

        <div class="hero-art">
          <div class="blob" aria-hidden="true"></div>
          <a class="ph big" routerLink="/product/sunday-hoodie" aria-label="Sunday Hoodie">
            @for (src of heroPhotos; track src; let i = $index) {
              <img [src]="src" alt="" [class.on]="i === heroIndex()" [attr.loading]="i ? 'lazy' : 'eager'" />
            }
          </a>
          <a class="ph small s1" routerLink="/product/little-black-dress" aria-label="Little Black Dress">
            <img src="/photos/little-black-dress-2-sm.jpg" alt="Little Black Dress, back view" />
          </a>
          <a class="ph small s2" routerLink="/product/butterfly-print-shirt" aria-label="Butterfly Print Shirt">
            <img src="/photos/butterfly-print-shirt-4-sm.jpg" alt="Butterfly Print Shirt, back view" />
          </a>
          @if (lowest()) {
          <div class="price-tag" aria-hidden="true"><span>from</span><strong>{{ lowest() | rand }}</strong></div>
          }
        </div>
      </div>
    </section>

    <!-- Marquee -->
    <div class="ticker" aria-hidden="true">
      <div class="ticker-track">
        @for (n of [1, 2]; track n) {
          @for (w of tickerWords; track w) { <span>{{ w }}</span><span class="star">✦</span> }
        }
      </div>
    </div>

    <!-- Departments -->
    <section class="section container depts-wrap">
      <div class="depts">
        @for (d of depts; track d.label) {
          <a class="dept" routerLink="/shop" [queryParams]="d.query">
            <img [src]="d.photo" [alt]="d.label" loading="lazy" />
            <span class="dept-label"><small>Shop</small>{{ d.label }} <app-icon name="arrow" [size]="20" /></span>
          </a>
        }
      </div>
    </section>

    <!-- Categories -->
    <section class="section container">
      <div class="section-head">
        <div>
          <span class="eyebrow">Shop by category</span>
          <h2>Find your <em>fit</em></h2>
        </div>
        <a routerLink="/shop" class="see-all">Shop everything <app-icon name="arrow" [size]="18" /></a>
      </div>
      <div class="cats">
        @for (c of cats(); track c.name) {
          <a class="cat" routerLink="/shop" [queryParams]="{ category: c.name }">
            <img [src]="c.photo" [alt]="c.name" loading="lazy" />
            <span class="cat-name">{{ c.name === 'Footwear' ? 'Shoes' : c.name }} <small>{{ c.count }} {{ c.count === 1 ? 'piece' : 'pieces' }}</small> <app-icon name="arrow" [size]="16" /></span>
          </a>
        }
      </div>
    </section>

    <!-- Featured -->
    <section class="section container">
      <div class="section-head">
        <div>
          <span class="eyebrow">Most loved</span>
          <h2>The <em>favourites</em></h2>
        </div>
        <a routerLink="/shop" class="see-all">View all <app-icon name="arrow" [size]="18" /></a>
      </div>
      @if (shop.loading()) {
        <div class="grid">
          @for (n of [1, 2, 3, 4]; track n) { <div class="skeleton sk"></div> }
        </div>
      } @else if (featured().length) {
        <div class="grid">
          @for (p of featured(); track p.id) { <app-product-card [product]="p" /> }
        </div>
      } @else {
        <p class="muted empty">The shop is being stocked. Check back soon!</p>
      }
    </section>

    <!-- Promise -->
    <section class="promise">
      <div class="container promise-grid">
        <div class="promise-big">
          <span class="eyebrow light">The Mzansi promise</span>
          <h2>Nothing in this shop<br />costs more than <em>R5.</em></h2>
          <p>Not the jackets. Not the sneakers. Not even the hoodies. It's a portfolio project, so prices are
            playful, but everything else is real: live stock, accounts, a bag that remembers you, and orders you can track.</p>
        </div>
        <ul class="perks">
          <li><app-icon name="truck" /><div><strong>Free delivery from R10</strong><span>Otherwise just R1.00, anywhere in SA</span></div></li>
          <li><app-icon name="refresh" /><div><strong>30-day easy returns</strong><span>Changed your mind? No stress.</span></div></li>
          <li><app-icon name="leaf" /><div><strong>Kinder fabrics</strong><span>Organic cotton, linen and recycled fibres</span></div></li>
        </ul>
      </div>
    </section>

    <!-- New in -->
    @if (newIn().length) {
      <section class="section container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Just landed</span>
            <h2>New <em>in</em></h2>
          </div>
          <a routerLink="/shop" [queryParams]="{ sort: 'new' }" class="see-all">See what's new <app-icon name="arrow" [size]="18" /></a>
        </div>
        <div class="grid">
          @for (p of newIn(); track p.id) { <app-product-card [product]="p" /> }
        </div>
      </section>
    }

    <!-- Editorial split -->
    <section class="section container split">
      <div class="split-art">
        <img class="sa1" src="/photos/denim-jacket-2.jpg" alt="Classic Denim Jacket, back view" loading="lazy" />
        <img class="sa2" src="/photos/studio-hoodie-1-sm.jpg" alt="Cloud Hoodie, front view" loading="lazy" />
      </div>
      <div class="split-copy">
        <span class="eyebrow">The cool-season edit</span>
        <h2>Layers for <em>Highveld</em> mornings</h2>
        <p class="muted">Cold at 7, hot by 12. Our canvas jackets, fleece hoodies and ribbed beanies are made to go on and come off all day long.</p>
        <a routerLink="/shop" [queryParams]="{ category: 'Outerwear' }" class="btn">Shop outerwear <app-icon name="arrow" [size]="18" /></a>
      </div>
    </section>
  `,
  styles: `
    /* Hero */
    .hero { position: relative; padding: 56px 0 72px; overflow: hidden; }
    .hero-grid { display: grid; grid-template-columns: 1.05fr 1fr; gap: 40px; align-items: center; }
    .pulse { width: 8px; height: 8px; border-radius: 50%; background: var(--clay); box-shadow: 0 0 0 0 rgba(180, 83, 46, 0.6); animation: pulse 2s infinite; }
    @keyframes pulse { 70% { box-shadow: 0 0 0 10px rgba(180, 83, 46, 0); } 100% { box-shadow: 0 0 0 0 rgba(180, 83, 46, 0); } }
    h1 { margin: 20px 0 22px; font-size: clamp(54px, 8.4vw, 116px); line-height: 0.95; letter-spacing: -0.045em; }
    h1 em, h2 em { font-style: italic; font-weight: 400; color: var(--clay); }
    .lede { max-width: 470px; font-size: 18px; color: var(--ink-soft); }
    .lede strong { color: var(--ink); }
    .hero-cta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 32px; }
    .stats { display: flex; gap: 36px; margin: 44px 0 0; padding-top: 28px; border-top: 1px solid var(--line); }
    .stats dt { font-family: var(--font-display); font-size: 34px; line-height: 1; }
    .stats dd { margin: 6px 0 0; font-size: 13px; color: var(--muted); }

    .hero-art { position: relative; aspect-ratio: 1 / 1.02; }
    .blob {
      position: absolute; inset: 8% 2% 4% 10%;
      background: radial-gradient(circle at 30% 30%, #f0d2c2, #e8c4ae 45%, #dcae93);
      border-radius: 46% 54% 42% 58% / 52% 44% 56% 48%;
      animation: morph 14s ease-in-out infinite;
    }
    @keyframes morph { 50% { border-radius: 58% 42% 55% 45% / 42% 58% 42% 58%; transform: rotate(6deg); } }
    .ph { position: absolute; display: block; overflow: hidden; border-radius: 22px; box-shadow: var(--shadow-lg); background: var(--cream); }
    .ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 25%; transition: transform 1s var(--ease); }
    .ph:hover img { transform: scale(1.05); }
    .big { width: 56%; height: 82%; left: 16%; top: 6%; animation: rise 1s var(--ease) both; }
    .big img { opacity: 0; transition: opacity 1.2s ease, transform 1s var(--ease); }
    .big img.on { opacity: 1; }
    .small { width: 30%; height: 40%; }
    .s1 { right: 2%; top: 2%; transform: rotate(4deg); animation: rise 1s var(--ease) both 0.15s; }
    .s2 { right: 6%; bottom: 4%; transform: rotate(-5deg); animation: rise 1s var(--ease) both 0.3s; }
    .price-tag {
      position: absolute; left: 2%; bottom: 10%; z-index: 2;
      display: grid; place-items: center; width: 118px; height: 118px;
      border-radius: 50%; background: var(--ink); color: var(--paper);
      transform: rotate(-12deg); box-shadow: var(--shadow);
      animation: spin-in 1.2s var(--ease) both 0.3s;
    }
    .price-tag span { font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; margin-bottom: -26px; opacity: 0.7; }
    .price-tag strong { font-family: var(--font-display); font-size: 30px; font-weight: 500; margin-top: 4px; }
    @keyframes spin-in { from { transform: rotate(-90deg) scale(0.4); opacity: 0; } }

    /* Ticker */
    .ticker { overflow: hidden; padding: 18px 0; background: var(--clay); color: var(--white); transform: rotate(-1.2deg) scale(1.02); }
    .ticker-track { display: flex; gap: 28px; width: max-content; animation: marquee 34s linear infinite; font-family: var(--font-display); font-size: 30px; font-style: italic; white-space: nowrap; }
    .star { font-style: normal; font-size: 18px; align-self: center; opacity: 0.8; }
    @keyframes marquee { to { transform: translateX(-50%); } }

    /* Sections */
    .section { padding-top: 96px; }
    .section-head { display: flex; align-items: end; justify-content: space-between; gap: 20px; margin-bottom: 32px; }
    h2 { margin-top: 10px; font-size: clamp(36px, 5vw, 60px); }
    .see-all { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; white-space: nowrap; border-bottom: 1.5px solid var(--ink); padding-bottom: 2px; }
    .see-all:hover { color: var(--clay); border-color: var(--clay); }

    .cats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .cat { position: relative; display: block; aspect-ratio: 3 / 4; border-radius: var(--radius); overflow: hidden; background: var(--cream); color: var(--white); }
    .cat img { width: 100%; height: 100%; object-fit: cover; object-position: center 25%; transition: transform 0.8s var(--ease); }
    .cat::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, rgba(28, 26, 23, 0.65), transparent 50%); }
    .cat:hover img { transform: scale(1.06); }
    .cat-name { position: absolute; z-index: 1; left: 18px; right: 18px; bottom: 16px; display: flex; align-items: center; gap: 8px; font-family: var(--font-display); font-size: 26px; }
    .cat-name small { font-family: var(--font-body); font-size: 13px; opacity: 0.8; margin-right: auto; }

    .depts-wrap { padding-top: 72px; }
    .depts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .dept { position: relative; display: block; aspect-ratio: 4 / 5; border-radius: var(--radius-lg); overflow: hidden; background: var(--cream); color: var(--white); }
    .dept img { width: 100%; height: 100%; object-fit: cover; object-position: center 25%; transition: transform 1s var(--ease); }
    .dept::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, rgba(28, 26, 23, 0.7), transparent 55%); }
    .dept:hover img { transform: scale(1.05); }
    .dept-label { position: absolute; z-index: 1; left: 24px; right: 24px; bottom: 22px; display: flex; align-items: flex-end; gap: 10px; font-family: var(--font-display); font-size: clamp(30px, 3.4vw, 46px); line-height: 1; }
    .dept-label small { position: absolute; top: -22px; font-family: var(--font-body); font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; opacity: 0.85; }
    .dept-label app-icon { margin-left: auto; margin-bottom: 6px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 28px 20px; }
    .sk { aspect-ratio: 4 / 5.6; }
    .empty { padding: 40px 0; }

    /* Promise */
    .promise { margin-top: 110px; padding: 96px 0; background: var(--ink); color: var(--paper); }
    .promise-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 56px; align-items: center; }
    .promise h2 { font-size: clamp(38px, 5.4vw, 72px); }
    .promise h2 em { color: #e3906c; }
    .promise p { max-width: 560px; margin-top: 22px; color: #bdb4a7; font-size: 17px; }
    .eyebrow.light { color: #e3906c; }
    .perks { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
    .perks li { display: flex; gap: 16px; align-items: center; padding: 20px 22px; border: 1px solid #36322d; border-radius: var(--radius); color: #e3906c; }
    .perks div { display: grid; color: var(--paper); }
    .perks span { color: #a49b8f; font-size: 14px; }

    /* Split */
    .split { display: grid; grid-template-columns: 1fr 1fr; gap: 56px; align-items: center; padding-bottom: 24px; }
    .split-art { position: relative; aspect-ratio: 1 / 1; border-radius: var(--radius-lg); overflow: hidden; }
    .split-art { background: #dfe3d1; }
    .sa1 { position: absolute; width: 62%; height: 84%; left: 8%; top: 8%; object-fit: cover; border-radius: 20px; box-shadow: var(--shadow-lg); }
    .sa2 { position: absolute; width: 36%; height: 46%; right: 6%; bottom: 8%; object-fit: cover; object-position: center 20%; border-radius: 18px; transform: rotate(5deg); box-shadow: var(--shadow-lg); }
    .split-copy { display: grid; gap: 18px; justify-items: start; }
    .split-copy p { max-width: 440px; font-size: 17px; }

    @media (max-width: 1080px) {
      .cats { grid-template-columns: repeat(2, 1fr); }
      .depts { grid-template-columns: 1fr 1fr; }
      .dept:last-child { grid-column: span 2; aspect-ratio: 2 / 1; }
      .grid { gap: 24px 14px; }
    }
    @media (max-width: 860px) {
      .hero { padding-top: 28px; }
      .hero-grid, .promise-grid, .split { grid-template-columns: 1fr; }
      .hero-art { max-width: 520px; width: 100%; margin: 0 auto; }
      .grid { grid-template-columns: repeat(2, 1fr); gap: 24px 14px; }
      .section { padding-top: 72px; }
    }
    @media (max-width: 600px) {
      h1 { font-size: 50px; }
      .lede { font-size: 16px; }
      .stats { gap: 20px; }
      .stats dt { font-size: 26px; }
      .cats { gap: 12px; }
      .cat-name { font-size: 20px; left: 12px; right: 12px; bottom: 12px; }
      .cat-name small { display: none; }
      .cat-name app-icon { margin-left: auto; }
      .section-head { flex-direction: column; align-items: start; }
      .ticker-track { font-size: 22px; }
      .price-tag { width: 92px; height: 92px; }
      .price-tag strong { font-size: 22px; }
      .promise { padding: 64px 0; margin-top: 80px; }
    }
  `,
})
export class Home {
  protected readonly shop = inject(ProductsService);
  protected readonly heroPhotos = ['/photos/sunday-hoodie-3.jpg', '/photos/white-tiered-dress-1.jpg', '/photos/denim-jacket-1.jpg', '/photos/pleated-party-skirt-3.jpg'];
  protected readonly heroIndex = signal(0);
  protected readonly depts = [
    { label: 'Women', query: { dept: 'women' }, photo: '/photos/coral-mini-dress-1-sm.jpg' },
    { label: 'Men', query: { dept: 'men' }, photo: '/photos/olive-bomber-jacket-1-sm.jpg' },
    { label: 'Shoes', query: { category: 'Footwear' }, photo: '/photos/tan-strappy-heels-1-sm.jpg' },
  ];
  /** Categories that have clothes, each shown with the photo of its first piece. */
  protected readonly cats = computed(() =>
    CATEGORIES.map((name) => {
      const items = this.shop.products().filter((p) => p.category === name);
      return { name, count: items.length, photo: smallPhoto(items[0]?.photos[0]?.src ?? '') };
    }).filter((c) => c.count),
  );
  protected readonly tickerWords = ['Nothing over R5', 'Soft cotton', 'Free delivery from R10', 'Made for Mzansi', 'New drops every Friday'];

  protected readonly lowest = computed(() => {
    const prices = this.shop.products().map((p) => p.price);
    return prices.length ? Math.min(...prices) : 0;
  });
  protected readonly count = computed(() => this.shop.products().length);
  protected readonly featured = computed(() => this.shop.featured().slice(0, 8));
  protected readonly newIn = computed(() => this.shop.newIn().slice(0, 4));

  constructor() {
    // The big hero photo slowly cross-fades between pieces.
    const timer = setInterval(() => this.heroIndex.set((this.heroIndex() + 1) % this.heroPhotos.length), 4500);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
