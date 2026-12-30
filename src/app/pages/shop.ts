import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductsService } from '../core/products.service';
import { ALL_SIZES, CATEGORIES, Gender, MAX_PRICE_CENTS } from '../core/models';
import { COLOUR_FAMILIES, familyOf } from '../core/colours';
import { forGender, parseSearch, searchProducts } from '../core/search';
import { ProductCard } from '../shared/product-card';
import { Icon, RandPipe } from '../shared/ui';

type Sort = 'featured' | 'low' | 'high' | 'new';

@Component({
  selector: 'app-shop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProductCard, Icon, RandPipe],
  template: `
    <section class="container page">
      <header class="head">
        <span class="eyebrow">{{ sale() ? 'On sale' : gender() ? gender() + "'s department" : 'The collection' }}</span>
        <h1 class="page-title">{{ heading() }}</h1>
        @if (q()) {
          <p class="muted">Results for “{{ q() }}” <button type="button" class="clear-q" (click)="set({ q: null })">Clear search</button></p>
        }
      </header>

      <div class="dept-row" role="group" aria-label="Department">
        <button type="button" class="dept" [class.active]="!gender()" (click)="set({ dept: null })">Everyone</button>
        <button type="button" class="dept" [class.active]="gender() === 'Women'" (click)="set({ dept: 'women' })">Women</button>
        <button type="button" class="dept" [class.active]="gender() === 'Men'" (click)="set({ dept: 'men' })">Men</button>
      </div>

      <div class="cat-row" role="group" aria-label="Category">
        <button type="button" class="chip" [class.active]="!category()" (click)="set({ category: null })">All</button>
        @for (c of categories(); track c.name) {
          <button type="button" class="chip" [class.active]="category() === c.name" (click)="set({ category: c.name })">{{ c.name === 'Footwear' ? 'Shoes' : c.name }} <small>{{ c.count }}</small></button>
        }
      </div>

      <div class="toolbar">
        <button type="button" class="btn btn-ghost btn-sm filter-btn" (click)="filtersOpen.set(!filtersOpen())" [attr.aria-expanded]="filtersOpen()">
          <app-icon name="filter" [size]="18" /> Filters @if (activeFilters()) { ({{ activeFilters() }}) }
        </button>
        <span class="muted count">{{ results().length }} {{ results().length === 1 ? 'piece' : 'pieces' }}</span>
        <label class="sort">
          <span class="muted">Sort</span>
          <select class="select" [value]="sort()" (change)="set({ sort: $any($event.target).value })">
            <option value="featured">Featured</option>
            <option value="new">Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
      </div>

      <div class="layout" [class.open]="filtersOpen()">
        <aside class="filters" aria-label="Filters">
          <div class="f-group">
            <h3>Colour @if (colour()) { <strong>{{ colour() }}</strong> }</h3>
            <div class="colours">
              @for (c of colours(); track c.name) {
                <button type="button" class="col" [class.active]="colour() === c.name" (click)="set({ colour: colour() === c.name ? null : c.name })"
                        [attr.aria-label]="c.name" [attr.aria-pressed]="colour() === c.name"><i [style.background]="c.hex"></i>{{ c.name }}</button>
              }
            </div>
          </div>
          <div class="f-group">
            <h3>Size</h3>
            <div class="sizes">
              @for (s of sizes(); track s) {
                <button type="button" class="size" [class.active]="size() === s" (click)="set({ size: size() === s ? null : s })" [attr.aria-pressed]="size() === s">{{ s }}</button>
              }
            </div>
          </div>
          <div class="f-group">
            <h3>Max price <strong>{{ maxPrice() | rand }}</strong></h3>
            <input type="range" min="50" [max]="maxCap" step="10" [value]="maxPrice()"
                   (input)="maxPrice.set(+$any($event.target).value)" aria-label="Maximum price" />
            <div class="range-labels muted"><span>R0.50</span><span>R5.00</span></div>
          </div>
          <div class="f-group">
            <label class="check">
              <input type="checkbox" [checked]="sale()" (change)="set({ sale: $any($event.target).checked ? 1 : null })" />
              <span>On sale only</span>
            </label>
          </div>
          @if (activeFilters()) {
            <button type="button" class="btn btn-ghost btn-sm" (click)="reset()">Clear all filters</button>
          }
        </aside>

        <div class="results">
          @if (shop.loading()) {
            <div class="grid">@for (n of [1, 2, 3, 4, 5, 6]; track n) { <div class="skeleton sk"></div> }</div>
          } @else if (shop.error()) {
            <p class="alert">{{ shop.error() }}</p>
          } @else if (results().length) {
            <div class="grid">
              @for (p of shown(); track p.id) { <app-product-card [product]="p" [prefer]="prefer()" /> }
            </div>
            @if (shown().length < results().length) {
              <div class="more">
                <p class="muted">Showing {{ shown().length }} of {{ results().length }}</p>
                <button type="button" class="btn btn-ghost" (click)="limit.set(limit() + pageSize)">Show more</button>
              </div>
            }
          } @else {
            <div class="none">
              <h2>Nothing matches… yet</h2>
              <p class="muted">Try another size, a higher price or a different search.</p>
              <button type="button" class="btn" (click)="reset()">Clear filters</button>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .head { display: grid; gap: 10px; margin-bottom: 28px; }
    .clear-q { border: 0; background: none; padding: 0 0 0 6px; text-decoration: underline; text-underline-offset: 3px; color: var(--clay); }
    .dept-row { display: flex; gap: 6px; margin-bottom: 16px; padding: 4px; width: fit-content; border-radius: 999px; background: var(--cream); }
    .dept { min-height: 42px; padding: 0 22px; border: 0; border-radius: 999px; background: none; font-weight: 600; color: var(--muted); transition: all 0.25s var(--ease); }
    .dept.active { background: var(--ink); color: var(--paper); }
    .cat-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; }
    .chip small { opacity: 0.6; font-size: 12px; }
    .toolbar { display: flex; align-items: center; gap: 16px; padding: 14px 0; margin-bottom: 28px; border-block: 1px solid var(--line); }
    .count { margin-right: auto; font-size: 14px; }
    .sort { display: flex; align-items: center; gap: 10px; font-size: 14px; }
    .sort .select { min-height: 40px; width: auto; padding: 6px 12px; font-size: 14px; }
    .layout { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 40px; align-items: start; }
    .filters { position: sticky; top: calc(var(--header-h) + 20px); display: grid; gap: 28px; }
    .f-group h3 { display: flex; justify-content: space-between; margin-bottom: 14px; font-family: var(--font-body); font-size: 13px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; }
    .f-group h3 strong { letter-spacing: 0; color: var(--clay); }
    .sizes { display: flex; flex-wrap: wrap; gap: 8px; }
    .colours { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 8px; }
    .col { display: flex; align-items: center; gap: 9px; min-height: 38px; padding: 0 8px; border: 1px solid transparent; border-radius: 10px; background: none; font-size: 14px; text-align: left; }
    .col i { flex-shrink: 0; width: 20px; height: 20px; border-radius: 50%; border: 1px solid rgba(28, 26, 23, 0.2); }
    .col:hover { background: var(--cream); }
    .col.active { border-color: var(--ink); background: var(--white); font-weight: 600; }
    .size { min-width: 46px; height: 40px; padding: 0 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--white); font-size: 14px; font-weight: 500; transition: all 0.2s; }
    .size:hover { border-color: var(--ink); }
    .size.active { background: var(--ink); border-color: var(--ink); color: var(--paper); }
    input[type='range'] { width: 100%; accent-color: var(--clay); }
    .range-labels { display: flex; justify-content: space-between; font-size: 12px; }
    .check { display: flex; align-items: center; gap: 10px; cursor: pointer; font-weight: 500; }
    .check input { width: 18px; height: 18px; accent-color: var(--clay); }
    .filter-btn { display: none; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px 20px; }
    .sk { aspect-ratio: 4 / 5.6; }
    .more { display: grid; justify-items: center; gap: 12px; padding-top: 44px; }
    .none { display: grid; justify-items: start; gap: 14px; padding: 48px 0; }
    .none h2 { font-size: 36px; }
    @media (max-width: 960px) {
      .layout { grid-template-columns: minmax(0, 1fr); }
      .filter-btn { display: inline-flex; }
      .filters { position: static; display: none; padding: 20px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--white); }
      .layout.open .filters { display: grid; }
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 14px; }
    }
    @media (max-width: 600px) {
      .sort span { display: none; }
      .toolbar { gap: 10px; }
    }
  `,
})
export class Shop {
  protected readonly shop = inject(ProductsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly maxCap = MAX_PRICE_CENTS;
  protected readonly filtersOpen = signal(false);
  protected readonly maxPrice = signal(MAX_PRICE_CENTS);

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly search = computed(() => parseSearch(this.q()));
  /** Department from the address (?dept=men) or from the search words ("men shoes"). */
  protected readonly gender = computed<Gender | null>(() => {
    const d = (this.params().get('dept') ?? '').toLowerCase();
    return d === 'men' ? 'Men' : d === 'women' ? 'Women' : this.search().gender;
  });
  protected readonly category = computed(() => this.params().get('category') ?? this.search().category);
  /** Categories that have pieces in the chosen department, with how many. */
  protected readonly categories = computed(() =>
    CATEGORIES.map((name) => ({ name, count: this.shop.products().filter((p) => p.category === name && forGender(p, this.gender())).length }))
      .filter((c) => c.count),
  );
  /** Only the sizes that pieces in view actually come in (clothes sizes, then shoe sizes). */
  protected readonly sizes = computed(() => {
    const used = new Set(this.shop.products().filter((p) => forGender(p, this.gender()) && (!this.category() || p.category === this.category())).flatMap((p) => p.sizes));
    return ALL_SIZES.filter((s) => used.has(s));
  });
  protected readonly size = computed(() => this.params().get('size'));
  protected readonly colour = computed(() => this.params().get('colour'));
  /** Only the colours that pieces in this department and category come in. */
  protected readonly colours = computed(() => {
    const used = new Set(this.shop.products().filter((p) => forGender(p, this.gender()) && (!this.category() || p.category === this.category())).flatMap((p) => p.colours.map(familyOf)));
    return COLOUR_FAMILIES.filter((c) => used.has(c.name));
  });
  /** Cards open on the colour that was filtered or searched for. */
  protected readonly prefer = computed(() => (this.colour() ? [this.colour()!] : this.search().words));
  protected readonly sale = computed(() => this.params().get('sale') === '1');
  protected readonly q = computed(() => (this.params().get('q') ?? '').trim());
  protected readonly sort = computed(() => (this.params().get('sort') as Sort) || 'featured');

  protected readonly heading = computed(() => {
    const cat = this.category() === 'Footwear' ? 'Shoes' : this.category();
    const g = this.gender();
    if (cat) return g ? `${g}'s ${cat.toLowerCase()}` : cat;
    if (g) return g === 'Men' ? "Men's clothing & shoes" : "Women's clothing & shoes";
    if (this.q()) return 'Search';
    return this.sale() ? 'The sale' : 'Shop all';
  });

  protected readonly activeFilters = computed(
    () => Number(!!this.size()) + Number(!!this.colour()) + Number(this.sale()) + Number(this.maxPrice() < MAX_PRICE_CENTS),
  );

  protected readonly results = computed(() => {
    const words = this.search().words;
    const list = searchProducts(this.shop.products().filter((p) =>
      forGender(p, this.gender()) &&
      (!this.category() || p.category === this.category()) &&
      (!this.size() || p.sizes.includes(this.size()!)) &&
      (!this.colour() || p.colours.some((c) => familyOf(c) === this.colour())) &&
      (!this.sale() || (p.was ?? 0) > p.price) &&
      p.price <= this.maxPrice(),
    ), words);
    switch (this.sort()) {
      case 'low': return [...list].sort((a, b) => a.price - b.price);
      case 'high': return [...list].sort((a, b) => b.price - a.price);
      case 'new': return [...list].sort((a, b) => Number(b.badge === 'New') - Number(a.badge === 'New') || (b.createdAt ?? 0) - (a.createdAt ?? 0));
      default: return list;
    }
  });

  /** 24 at a time; any new filter, search or sort starts from the top again. */
  protected readonly pageSize = 24;
  protected readonly limit = linkedSignal({ source: () => [this.params(), this.maxPrice()], computation: () => 24 });
  protected readonly shown = computed(() => this.results().slice(0, this.limit()));

  protected set(change: Record<string, string | number | null>) {
    this.router.navigate([], { relativeTo: this.route, queryParams: change, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected reset() {
    this.maxPrice.set(MAX_PRICE_CENTS);
    this.set({ size: null, colour: null, sale: null, q: null, category: null, dept: null });
  }
}
