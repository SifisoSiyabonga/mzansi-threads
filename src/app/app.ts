import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/auth.service';
import { CartService } from './core/cart.service';
import { CATEGORIES } from './core/models';
import { CartDrawer } from './shared/cart-drawer';
import { Icon, ToastService } from './shared/ui';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, Icon, CartDrawer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  protected readonly toasts = inject(ToastService).toasts;
  private readonly router = inject(Router);

  protected readonly categories = CATEGORIES;
  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);
  protected readonly accountOpen = signal(false);
  protected readonly greeting = computed(() => (this.auth.firstName() ? `Hi, ${this.auth.firstName()}` : 'My account'));
  private readonly hello = viewChild<ElementRef<HTMLElement>>('hello');
  protected readonly year = new Date().getFullYear();

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.menuOpen.set(false);
      this.accountOpen.set(false);
      this.cart.drawerOpen.set(false);
    });
  }

  @HostListener('window:scroll')
  onScroll() {
    this.scrolled.set(window.scrollY > 8);
  }

  /** A click anywhere else closes the account menu. */
  @HostListener('document:click', ['$event'])
  onClick(event: Event) {
    if (this.accountOpen() && !this.hello()?.nativeElement.contains(event.target as Node)) this.accountOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (!this.accountOpen()) return;
    this.accountOpen.set(false);
    this.hello()?.nativeElement.focus();
  }

  protected search(term: string) {
    this.router.navigate(['/shop'], { queryParams: { q: term.trim() || null } });
  }

  protected async logout() {
    await this.auth.logout();
    this.router.navigate(['/']);
  }
}
