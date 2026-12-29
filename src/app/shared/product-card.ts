import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { Product } from '../core/models';
import { Garment, tint } from './garment';
import { Icon, RandPipe, ToastService } from './ui';

@Component({
  selector: 'app-product-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Garment, Icon, RandPipe],
  template: `
    @let p = product();
    <article class="card-p">
      <a class="tile" [routerLink]="['/product', p.id]" [queryParams]="{ colour: colour().name }"
         [style.background]="bg()" [attr.aria-label]="p.name + ', ' + (p.price | rand)">
        <div class="art"><app-garment [kind]="p.kind" [colour]="colour().hex" /></div>
        @if (p.badge) {
          <span class="badge" [class.clay]="p.badge === 'Sale'" [class.olive]="p.badge === 'New'">{{ p.badge }}</span>
        }
        <span class="quick">View</span>
      </a>
      <button class="wish" type="button" (click)="toggleWish()" [class.on]="wished()"
              [attr.aria-label]="wished() ? 'Remove from wishlist' : 'Save to wishlist'" [attr.aria-pressed]="wished()">
        <app-icon name="heart" [size]="20" [filled]="wished()" />
      </button>

      <div class="meta">
        <div class="row">
          <a [routerLink]="['/product', p.id]" class="name">{{ p.name }}</a>
          <span class="price">
            @if (p.was && p.was > p.price) { <s>{{ p.was | rand }}</s> }
            <strong [class.sale]="p.was && p.was > p.price">{{ p.price | rand }}</strong>
          </span>
        </div>
        <div class="row">
          <span class="cat">{{ p.category }}</span>
          <div class="dots" role="group" [attr.aria-label]="'Colours of ' + p.name">
            @for (c of p.colours; track c.name; let i = $index) {
              <button type="button" class="dot" [style.background]="c.hex" [class.active]="i === picked()"
                      (click)="picked.set(i)" (mouseenter)="picked.set(i)" [attr.aria-label]="c.name"
                      [attr.aria-pressed]="i === picked()"></button>
            }
          </div>
        </div>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; }
    .card-p { position: relative; }
    .tile {
      position: relative; display: grid; place-items: center;
      aspect-ratio: 4 / 5; border-radius: var(--radius); overflow: hidden;
      transition: background 0.5s var(--ease);
    }
    .art {
      width: 68%; height: 78%;
      transition: transform 0.7s var(--ease);
      filter: drop-shadow(0 18px 18px rgba(28, 26, 23, 0.12));
    }
    .tile:hover .art { transform: scale(1.06) rotate(-2deg); }
    .badge { position: absolute; top: 14px; left: 14px; }
    .quick {
      position: absolute; left: 14px; right: 14px; bottom: 14px;
      display: grid; place-items: center; min-height: 44px;
      border-radius: 999px; background: rgba(251, 248, 243, 0.92); backdrop-filter: blur(6px);
      font-weight: 600; font-size: 14px;
      opacity: 0; transform: translateY(10px); transition: all 0.35s var(--ease);
    }
    .tile:hover .quick, .tile:focus-visible .quick { opacity: 1; transform: none; }
    .wish {
      position: absolute; top: 10px; right: 10px;
      display: grid; place-items: center; width: 40px; height: 40px;
      border: 0; border-radius: 50%; background: rgba(251, 248, 243, 0.85);
      color: var(--ink); transition: transform 0.25s var(--ease), color 0.2s;
    }
    .wish:hover { transform: scale(1.1); }
    .wish.on { color: var(--clay); }
    .meta { padding: 14px 2px 0; display: grid; gap: 6px; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .name { font-weight: 600; font-size: 15px; line-height: 1.3; }
    .name:hover { text-decoration: underline; text-underline-offset: 3px; }
    .price { display: flex; gap: 8px; align-items: baseline; white-space: nowrap; font-size: 15px; }
    .price s { color: var(--muted); font-size: 13px; }
    .price .sale { color: var(--clay); }
    .cat { font-size: 13px; color: var(--muted); }
    .dots { display: flex; gap: 6px; }
    .dot {
      width: 16px; height: 16px; padding: 0; border-radius: 50%;
      border: 1px solid rgba(28, 26, 23, 0.18); box-shadow: 0 0 0 2px var(--paper);
      transition: box-shadow 0.2s;
    }
    .dot.active { box-shadow: 0 0 0 2px var(--paper), 0 0 0 3.5px var(--ink); }
    @media (hover: none) { .quick { display: none; } }
  `,
})
export class ProductCard {
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);

  readonly product = input.required<Product>();
  protected readonly picked = signal(0);
  protected readonly colour = computed(() => this.product().colours[this.picked()] ?? this.product().colours[0]);
  protected readonly bg = computed(() => tint(this.colour().hex));
  protected readonly wished = computed(() => this.cart.wishlist().includes(this.product().id));

  protected toggleWish() {
    this.cart.toggleWish(this.product().id);
    this.toast.show(this.wished() ? 'Saved to your wishlist' : 'Removed from your wishlist', 'info');
  }
}
