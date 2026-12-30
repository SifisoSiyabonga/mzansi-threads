import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { photosFor } from '../core/colours';
import { ALL_SIZES, CATEGORIES, Category, Colour, GENDERS, Gender, MAX_PRICE_CENTS, Order, OrderStatus, Product, smallPhoto } from '../core/models';
import { OrdersService } from '../core/orders.service';
import { ProductsService } from '../core/products.service';
import { Icon, RandPipe, ToastService } from '../shared/ui';
import { STATUS_LABEL } from './orders';

interface Draft {
  id: string;
  name: string;
  description: string;
  priceRand: number | null;
  wasRand: number | null;
  category: Category;
  gender: Gender;
  kind: Product['kind'];
  colours: { name: string; hex: string; photosText: string; from?: Colour }[];
  sizes: string[];
  badge: '' | 'New' | 'Bestseller' | 'Sale';
  featured: boolean;
  detailsText: string;
  createdAt?: number;
}

function slug(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

@Component({
  selector: 'app-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DatePipe, Icon, RandPipe],
  template: `
    <section class="container page">
      <div class="head">
        <div>
          <span class="eyebrow">Shop owner</span>
          <h1 class="page-title">Dashboard</h1>
        </div>
        <div class="tabs" role="tablist">
          <button type="button" role="tab" [class.on]="tab() === 'orders'" (click)="tab.set('orders')">Orders</button>
          <button type="button" role="tab" [class.on]="tab() === 'products'" (click)="tab.set('products')">Products</button>
        </div>
      </div>

      <div class="kpis">
        <div class="kpi"><span>Order value</span><strong>{{ revenue() | rand }}</strong></div>
        <div class="kpi"><span>Orders</span><strong>{{ activeOrders().length }}</strong></div>
        <div class="kpi"><span>To pack</span><strong>{{ toPack() }}</strong></div>
        <div class="kpi"><span>Products</span><strong>{{ shop.products().length }}</strong></div>
      </div>

      @if (tab() === 'orders') {
        <div class="filters">
          @for (f of orderFilters; track f) {
            <button type="button" class="chip" [class.active]="orderFilter() === f" (click)="orderFilter.set(f)">
              {{ f === 'all' ? 'All' : label[f] }}
            </button>
          }
        </div>
        @if (shownOrders().length) {
          <div class="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                @for (o of shownOrders(); track o.id) {
                  <tr>
                    <td><strong>#{{ o.id.slice(0, 6).toUpperCase() }}</strong><br /><span class="muted">{{ o.createdAt | date: 'd MMM, HH:mm' }}</span></td>
                    <td>{{ o.address.fullName }}<br /><span class="muted">{{ o.address.city }}, {{ o.address.province }}</span></td>
                    <td>
                      <div class="mini">
                        @for (l of o.items.slice(0, 4); track $index) {
                          <img class="mt" [src]="l.image" [alt]="l.name" [title]="l.qty + ' × ' + l.name" />
                        }
                      </div>
                    </td>
                    <td><strong>{{ o.total | rand }}</strong></td>
                    <td>
                      <select class="select status" [attr.data-s]="o.status" [value]="o.status" (change)="setStatus(o, $any($event.target).value)" [attr.aria-label]="'Status of order ' + o.id.slice(0, 6)">
                        @for (s of statuses; track s) { <option [value]="s">{{ label[s] }}</option> }
                      </select>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <p class="muted none">No orders here yet. Place one from the shop to see it appear live.</p>
        }
      } @else {
        <div class="prod-bar">
          <button type="button" class="btn btn-clay btn-sm" (click)="edit(null)"><app-icon name="plus" [size]="18" /> Add a product</button>
          @if (!shop.products().length) {
            <button type="button" class="btn btn-ghost btn-sm" (click)="loadSamples()" [disabled]="busy()">
              <app-icon name="download" [size]="18" /> Load the starting collection
            </button>
          }
        </div>
        <div class="prod-grid">
          @for (p of shop.products(); track p.id) {
            <div class="prod card">
              <img class="pt" [src]="small(p.photos[0]?.src || '')" [alt]="p.name" />
              <div class="pi">
                <strong>{{ p.name }}</strong>
                <span class="muted">{{ p.gender }} · {{ p.category }} · {{ p.price | rand }} @if (p.badge) { · {{ p.badge }} }</span>
              </div>
              <div class="pa">
                <button type="button" class="icon-btn" (click)="edit(p)" [attr.aria-label]="'Edit ' + p.name"><app-icon name="edit" [size]="18" /></button>
                <button type="button" class="icon-btn" (click)="remove(p)" [attr.aria-label]="'Delete ' + p.name"><app-icon name="trash" [size]="18" /></button>
              </div>
            </div>
          }
        </div>
      }
    </section>

    <!-- Product editor -->
    @if (draft(); as d) {
      <div class="scrim" (click)="draft.set(null)"></div>
      <aside class="editor" role="dialog" aria-modal="true" aria-labelledby="ed-title">
        <header>
          <h2 id="ed-title">{{ d.createdAt !== undefined ? 'Edit product' : 'New product' }}</h2>
          <button type="button" class="icon-btn" (click)="draft.set(null)" aria-label="Close"><app-icon name="close" /></button>
        </header>
        <form #f="ngForm" (ngSubmit)="save(d, f.valid)" novalidate>
          <div class="preview">
            @for (ph of draftPhotos(d); track $index) {
              <figure><img [src]="ph.src" [alt]="ph.view" (error)="$any($event.target).style.opacity = 0.2" /><figcaption>{{ ph.view }}</figcaption></figure>
            } @empty { <p class="muted">Add at least one photo below.</p> }
          </div>
          <div class="field"><label for="p-name">Name</label>
            <input id="p-name" name="name" class="input" [(ngModel)]="d.name" required maxlength="60" /></div>
          <div class="field"><label for="p-desc">Description</label>
            <textarea id="p-desc" name="description" class="textarea" [(ngModel)]="d.description" required maxlength="400"></textarea></div>
          <div class="two">
            <div class="field"><label for="p-price">Price (R, max 5.00)</label>
              <input id="p-price" name="price" type="number" class="input" [(ngModel)]="d.priceRand" required min="0.01" [max]="maxRand" step="0.01" /></div>
            <div class="field"><label for="p-was">Was (optional)</label>
              <input id="p-was" name="was" type="number" class="input" [(ngModel)]="d.wasRand" min="0.01" [max]="maxRand" step="0.01" /></div>
          </div>
          <div class="two">
            <div class="field"><label for="p-cat">Category</label>
              <select id="p-cat" name="category" class="select" [(ngModel)]="d.category">
                @for (c of categories; track c) { <option [value]="c">{{ c }}</option> }
              </select></div>
            <div class="field"><label for="p-gender">Who is it for</label>
              <select id="p-gender" name="gender" class="select" [(ngModel)]="d.gender">
                @for (g of genders; track g) { <option [value]="g">{{ g }}</option> }
              </select></div>
          </div>
          <div class="field">
            <label>Colours, each with its own photos</label>
            @for (c of d.colours; track $index; let i = $index) {
              <div class="colour-row">
                <input type="color" [name]="'hex' + i" [(ngModel)]="c.hex" [attr.aria-label]="'Colour ' + (i + 1)" />
                <input class="input" [name]="'cname' + i" [(ngModel)]="c.name" required maxlength="24" placeholder="Colour name" />
                @if (d.colours.length > 1) {
                  <button type="button" class="icon-btn" (click)="d.colours.splice(i, 1)" aria-label="Remove colour"><app-icon name="close" [size]="18" /></button>
                }
              </div>
              <textarea class="textarea photos-box" [name]="'photos' + i" [(ngModel)]="c.photosText" required
                        [attr.aria-label]="'Photos of ' + (c.name || 'colour ' + (i + 1))"
                        placeholder="/photos/denim-jacket-1.jpg | Front&#10;/photos/denim-jacket-2.jpg | Back"></textarea>
            }
            @if (d.colours.length < 8) {
              <button type="button" class="add-c" (click)="d.colours.push({ name: '', hex: '#b4532e', photosText: '' })">+ Add a colour</button>
            }
            <small class="muted">Photos: one per line, as address | angle. Use a file from the site's photos folder or a full https:// address.</small>
          </div>
          <div class="field">
            <label>Sizes</label>
            <div class="sizes">
              @for (s of allSizes; track s) {
                <button type="button" class="size" [class.active]="d.sizes.includes(s)" (click)="toggleSize(d, s)">{{ s }}</button>
              }
            </div>
          </div>
          <div class="two">
            <div class="field"><label for="p-badge">Badge</label>
              <select id="p-badge" name="badge" class="select" [(ngModel)]="d.badge">
                <option value="">None</option><option>New</option><option>Bestseller</option><option>Sale</option>
              </select></div>
            <label class="check"><input type="checkbox" name="featured" [(ngModel)]="d.featured" /> Show on home page</label>
          </div>
          <div class="field"><label for="p-details">Details (one per line)</label>
            <textarea id="p-details" name="details" class="textarea" [(ngModel)]="d.detailsText" maxlength="400"></textarea></div>

          @if (formError()) { <p class="alert" role="alert">{{ formError() }}</p> }
          <button class="btn btn-block" type="submit" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Save product' }}</button>
        </form>
      </aside>
    }
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: end; gap: 20px; margin-bottom: 28px; flex-wrap: wrap; }
    .page-title { margin-top: 8px; }
    .tabs { display: flex; padding: 4px; border-radius: 999px; background: var(--cream); }
    .tabs button { min-height: 42px; padding: 0 22px; border: 0; border-radius: 999px; background: none; font-weight: 600; color: var(--muted); }
    .tabs button.on { background: var(--white); color: var(--ink); box-shadow: var(--shadow-sm); }
    .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 32px; }
    .kpi { display: grid; gap: 6px; padding: 20px 22px; border-radius: var(--radius); background: var(--white); border: 1px solid var(--line); }
    .kpi span { font-size: 13px; color: var(--muted); }
    .kpi strong { font-family: var(--font-display); font-size: 34px; font-weight: 500; line-height: 1; }
    .kpi:first-child { background: var(--ink); color: var(--paper); border-color: var(--ink); }
    .kpi:first-child span { color: #a49b8f; }
    .filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
    .table-wrap { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--radius); background: var(--white); }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th, td { padding: 14px 18px; text-align: left; border-bottom: 1px solid var(--line); vertical-align: middle; }
    tbody tr:last-child td { border: 0; }
    th { font-size: 12px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
    .mini { display: flex; gap: 4px; }
    .mt { display: block; width: 36px; height: 45px; object-fit: cover; border-radius: 8px; background: var(--cream); }
    .status { min-height: 38px; width: auto; padding: 6px 10px; font-size: 14px; font-weight: 600; }
    .status[data-s='placed'] { background: var(--clay-soft); }
    .status[data-s='packed'], .status[data-s='shipped'] { background: #f6ecd2; }
    .status[data-s='delivered'] { background: var(--olive-soft); }
    .status[data-s='cancelled'] { background: #eee; color: var(--muted); }
    .none { padding: 24px 0; }
    .prod-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 18px; }
    .prod-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
    .prod { display: flex; align-items: center; gap: 14px; padding: 10px 10px 10px 10px; }
    .pt { flex-shrink: 0; width: 60px; height: 75px; object-fit: cover; object-position: center 30%; border-radius: 10px; background: var(--cream); }
    .pi { flex: 1; display: grid; font-size: 14px; line-height: 1.4; }
    .pa { display: flex; }
    .scrim { position: fixed; inset: 0; z-index: 70; background: rgba(28, 26, 23, 0.45); }
    .editor { position: fixed; inset: 0 0 0 auto; z-index: 71; width: min(520px, 100vw); overflow-y: auto; background: var(--paper); box-shadow: var(--shadow-lg); animation: slide 0.45s var(--ease) both; }
    @keyframes slide { from { transform: translateX(100%); } }
    .editor header { position: sticky; top: 0; z-index: 1; display: flex; justify-content: space-between; align-items: center; padding: 16px 22px; background: var(--paper); border-bottom: 1px solid var(--line); }
    .editor h2 { font-size: 28px; }
    .editor form { display: grid; gap: 16px; padding: 22px; }
    .preview { display: flex; gap: 8px; overflow-x: auto; padding: 4px 0; }
    .preview figure { flex: 0 0 96px; margin: 0; }
    .preview img { width: 96px; height: 120px; object-fit: cover; border-radius: 10px; background: var(--cream); }
    .preview figcaption { font-size: 12px; text-align: center; color: var(--muted); }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: end; }
    .photos-box { min-height: 72px; font-size: 14px; }
    .colour-row { display: flex; gap: 8px; align-items: center; }
    .colour-row input[type='color'] { flex-shrink: 0; width: 50px; height: 50px; padding: 4px; border: 1px solid var(--line); border-radius: 10px; background: var(--white); }
    .add-c { justify-self: start; border: 0; background: none; padding: 4px 0; color: var(--clay); font-weight: 600; }
    .sizes { display: flex; flex-wrap: wrap; gap: 6px; }
    .size { min-width: 44px; height: 38px; padding: 0 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--white); font-size: 13px; font-weight: 600; }
    .size.active { background: var(--ink); color: var(--paper); border-color: var(--ink); }
    .check { display: flex; align-items: center; gap: 10px; min-height: 50px; font-weight: 500; }
    .check input { width: 18px; height: 18px; accent-color: var(--clay); }
    @media (max-width: 860px) { .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `,
})
export class Admin {
  protected readonly shop = inject(ProductsService);
  private readonly ordersService = inject(OrdersService);
  private readonly toast = inject(ToastService);

  protected readonly tab = signal<'orders' | 'products'>('orders');
  protected readonly orders = signal<Order[]>([]);
  protected readonly orderFilter = signal<'all' | OrderStatus>('all');
  protected readonly draft = signal<Draft | null>(null);
  protected readonly busy = signal(false);
  protected readonly formError = signal('');

  protected readonly label = STATUS_LABEL;
  protected readonly statuses: OrderStatus[] = ['placed', 'packed', 'shipped', 'delivered', 'cancelled'];
  protected readonly orderFilters: ('all' | OrderStatus)[] = ['all', ...this.statuses];
  protected readonly categories = CATEGORIES;
  protected readonly genders = GENDERS;
  protected readonly allSizes = ALL_SIZES;
  protected readonly maxRand = MAX_PRICE_CENTS / 100;
  protected small = smallPhoto;

  protected readonly activeOrders = computed(() => this.orders().filter((o) => o.status !== 'cancelled'));
  protected readonly revenue = computed(() => this.activeOrders().reduce((n, o) => n + o.total, 0));
  protected readonly toPack = computed(() => this.orders().filter((o) => o.status === 'placed').length);
  protected readonly shownOrders = computed(() =>
    this.orderFilter() === 'all' ? this.orders() : this.orders().filter((o) => o.status === this.orderFilter()),
  );

  constructor() {
    const stop = this.ordersService.watchAll(
      (list) => this.orders.set(list),
      () => this.toast.show('Could not load orders', 'error'),
    );
    inject(DestroyRef).onDestroy(stop);
  }

  protected async setStatus(o: Order, status: OrderStatus) {
    try {
      await this.ordersService.setStatus(o.id, status);
      this.toast.show(`Order #${o.id.slice(0, 6).toUpperCase()} is now “${STATUS_LABEL[status]}”`);
    } catch {
      this.toast.show('Could not update the order', 'error');
    }
  }

  protected edit(p: Product | null) {
    this.formError.set('');
    this.draft.set(p ? {
      id: p.id, name: p.name, description: p.description,
      priceRand: p.price / 100, wasRand: p.was ? p.was / 100 : null,
      category: p.category, gender: p.gender ?? 'Unisex', kind: p.kind, colours: p.colours.map((c) => ({ name: c.name, hex: c.hex, from: c, photosText: photosFor(p, c).map((ph) => ph.src + ' | ' + ph.view).join('\n') })), sizes: [...p.sizes],
      badge: p.badge ?? '', featured: p.featured, detailsText: p.details.join('\n'), createdAt: p.createdAt,
    } : {
      id: '', name: '', description: '', priceRand: null, wasRand: null,
      category: 'Tops', gender: 'Women', kind: 'tee', colours: [{ name: 'Clay', hex: '#b4532e', photosText: '' }], sizes: ['S', 'M', 'L'],
      badge: 'New', featured: false, detailsText: '',
    });
  }

  /** Every photo in the editor, for the preview strip. */
  protected draftPhotos(d: Draft) {
    return d.colours.flatMap((c) => this.readPhotos(c.photosText));
  }

  /** The photos typed for one colour: one per line, "address | angle". */
  private readPhotos(text: string) {
    return text.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 6).map((line, i) => {
      const [src, view] = line.split('|').map((x) => x.trim());
      return { src, view: view || (i ? 'View ' + (i + 1) : 'Front') };
    }).filter((ph) => ph.src.startsWith('/photos/') || ph.src.startsWith('https://'));
  }

  /** A product id not used yet, so a new product never replaces an existing one. */
  private freeId(base: string): string {
    let id = base;
    for (let n = 2; this.shop.byId(id); n++) id = `${base}-${n}`;
    return id;
  }

  protected toggleSize(d: Draft, s: string) {
    d.sizes = d.sizes.includes(s) ? d.sizes.filter((x) => x !== s) : [...d.sizes, s];
  }

  protected async save(d: Draft, valid: boolean | null) {
    this.formError.set('');
    const price = Math.round((d.priceRand ?? 0) * 100);
    const was = d.wasRand ? Math.round(d.wasRand * 100) : null;
    // The price check comes first so a price over R5 gets its own clear message.
    if (d.priceRand !== null && (price < 1 || price > MAX_PRICE_CENTS)) {
      this.formError.set('The price must be between R0.01 and R5.00. Nothing in this shop costs more than R5!');
      return;
    }
    if (d.colours.some((c) => !this.readPhotos(c.photosText).length)) {
      this.formError.set('Every colour needs at least one photo.');
      return;
    }
    if (!valid || !d.sizes.length || d.colours.some((c) => !c.name.trim())) {
      this.formError.set('Please fill in the name, description, price, every colour name and at least one size.');
      return;
    }
    if (was !== null && (was > MAX_PRICE_CENTS || was <= price)) {
      this.formError.set('The “was” price must be higher than the price, and no more than R5.00.');
      return;
    }
    this.busy.set(true);
    try {
      await this.shop.save({
        id: d.id || this.freeId(slug(d.name) || 'item'),
        name: d.name.trim(), description: d.description.trim(), price, was,
        category: d.category, gender: d.gender, kind: d.category === 'Footwear' ? 'sneaker' : d.kind,
        colours: d.colours.map((c) => ({
          name: c.name.trim(), hex: c.hex, photos: this.readPhotos(c.photosText),
          // Keep the colour group and photo credit unless the colour itself was changed.
          ...(c.from?.family && c.from.hex === c.hex ? { family: c.from.family } : {}),
          ...(c.from?.credit ? { credit: c.from.credit } : {}),
        })),
        sizes: d.sizes, badge: d.badge || null, featured: d.featured,
        details: d.detailsText.split('\n').map((x) => x.trim()).filter(Boolean),
        photos: this.readPhotos(d.colours[0].photosText),
        credit: this.shop.byId(d.id)?.credit ?? null,
        createdAt: d.createdAt,
      });
      this.toast.show(`${d.name} saved`);
      this.draft.set(null);
    } catch (err) {
      this.formError.set((err as Error).message || 'Could not save. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(p: Product) {
    if (!confirm(`Delete “${p.name}” from the shop?`)) return;
    try {
      await this.shop.remove(p.id);
      this.toast.show(`${p.name} deleted`, 'info');
    } catch {
      this.toast.show('Could not delete it', 'error');
    }
  }

  protected async loadSamples() {
    this.busy.set(true);
    try {
      const count = await this.shop.loadSamples();
      this.toast.show(`${count} pieces added to the shop`);
    } catch {
      this.toast.show('Could not add the samples', 'error');
    } finally {
      this.busy.set(false);
    }
  }
}
