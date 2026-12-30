import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { photosFor, preferredColour } from '../core/colours';
import { Product, smallPhoto } from '../core/models';
import { Icon, RandPipe, ToastService } from './ui';

@Component({
  selector: 'app-product-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, RandPipe],
  template: `
    @let p = product();
    <article class="card-p">
      <a class="tile" [routerLink]="['/product', p.id]" [queryParams]="link()" [attr.aria-label]="p.name + ', ' + (p.price | rand)">
        <img class="main" [src]="first()" [alt]="p.name + ' in ' + colour()?.name" loading="lazy" decoding="async" />
        @if (second(); as s) {
          <!-- On hover the card turns to the next angle (usually the back), like big online shops. -->
          <img class="alt" [src]="s" alt="" aria-hidden="true" loading="lazy" decoding="async" />
        }
        @if (p.badge) {
          <span class="badge" [class.clay]="p.badge === 'Sale'" [class.olive]="p.badge === 'New'">{{ p.badge }}</span>
        }
        @if (p.colours.length > 1) {
          <span class="views">{{ p.colours.length }} colours</span>
        }
      </a>
      <button class="wish" type="button" (click)="toggleWish()" [class.on]="wished()"
              [attr.aria-label]="wished() ? 'Remove from wishlist' : 'Save to wishlist'" [attr.aria-pressed]="wished()">
        <app-icon name="heart" [size]="20" [filled]="wished()" />
      </button>

      <div class="meta">
        <div class="row">
          <a [routerLink]="['/product', p.id]" [queryParams]="link()" class="name">{{ p.name }}</a>
          <span class="price">
            @if (p.was && p.was > p.price) { <s>{{ p.was | rand }}</s> }
            <strong [class.sale]="p.was && p.was > p.price">{{ p.price | rand }}</strong>
          </span>
        </div>
        <div class="row">
          <span class="cat">{{ colour()?.name }}</span>
          @if (p.colours.length > 1) {
            <span class="dots" role="group" [attr.aria-label]="'Colours of ' + p.name">
              @for (c of p.colours; track c.name; let i = $index) {
                <button type="button" class="dot" [class.active]="i === picked()" (click)="picked.set(i)"
                        [attr.aria-label]="c.name" [attr.aria-pressed]="i === picked()" [title]="c.name"><i [style.background]="c.hex"></i></button>
              }
            </span>
          }
        </div>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; }
    .card-p { position: relative; }
    .tile {
      position: relative; display: block;
      aspect-ratio: 4 / 5; border-radius: var(--radius); overflow: hidden;
      background: var(--cream);
    }
    .tile img {
      position: absolute; inset: 0; width: 100%; height: 100%;
      object-fit: cover; object-position: center 30%;
      transition: opacity 0.6s var(--ease), transform 1.2s var(--ease);
    }
    .alt { opacity: 0; }
    .tile:hover .main { transform: scale(1.04); }
    .tile:hover .alt { opacity: 1; transform: scale(1.04); }
    .badge { position: absolute; top: 14px; left: 14px; z-index: 1; }
    .views {
      position: absolute; left: 12px; bottom: 12px; z-index: 1;
      padding: 4px 10px; border-radius: 999px;
      background: rgba(251, 248, 243, 0.9); font-size: 12px; font-weight: 600;
    }
    .wish {
      position: absolute; top: 10px; right: 10px; z-index: 1;
      display: grid; place-items: center; width: 40px; height: 40px;
      border: 0; border-radius: 50%; background: rgba(251, 248, 243, 0.9);
      color: var(--ink); transition: transform 0.25s var(--ease), color 0.2s;
    }
    .wish:hover { transform: scale(1.1); }
    .wish.on { color: var(--clay); }
    .meta { padding: 14px 2px 0; display: grid; gap: 6px; }
    .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 2px 12px; }
    .name { font-weight: 600; font-size: 15px; line-height: 1.3; }
    .name:hover { text-decoration: underline; text-underline-offset: 3px; }
    .price { display: flex; gap: 8px; align-items: baseline; white-space: nowrap; font-size: 15px; }
    .price s { color: var(--muted); font-size: 13px; }
    .price .sale { color: var(--clay); }
    .cat { font-size: 13px; color: var(--muted); }
    .dots { display: flex; flex-wrap: wrap; margin: 0 -5px; }
    .dot { display: grid; place-items: center; width: 26px; height: 26px; padding: 0; border: 0; background: none; border-radius: 50%; }
    .dot i { width: 14px; height: 14px; border-radius: 50%; border: 1px solid rgba(28, 26, 23, 0.25); transition: box-shadow 0.2s; }
    .dot.active i { box-shadow: 0 0 0 2px var(--paper), 0 0 0 3.5px var(--ink); }
    @media (hover: none) { .alt { display: none; } }
  `,
})
export class ProductCard {
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);

  readonly product = input.required<Product>();
  /** Colour words from the filter or search: the card opens on a matching colour. */
  readonly prefer = input<string[]>([]);
  protected readonly picked = linkedSignal(() => preferredColour(this.product(), this.prefer()));
  protected readonly colour = computed(() => this.product().colours[this.picked()] ?? this.product().colours[0]);
  private readonly photos = computed(() => photosFor(this.product(), this.colour()));
  protected readonly first = computed(() => smallPhoto(this.photos()[0]?.src ?? ''));
  protected readonly second = computed(() => {
    const p = this.photos()[1];
    return p ? smallPhoto(p.src) : null;
  });
  protected readonly link = computed(() => (this.product().colours.length > 1 ? { colour: this.colour()?.name } : {}));
  protected readonly wished = computed(() => this.cart.wishlist().includes(this.product().id));

  protected toggleWish() {
    this.cart.toggleWish(this.product().id);
    this.toast.show(this.wished() ? 'Saved to your wishlist' : 'Removed from your wishlist', 'info');
  }
}
