import { Routes } from '@angular/router';
import { adminGuard, signedInGuard } from './core/guards';

export const routes: Routes = [
  { path: '', title: 'Mzansi Threads · Good clothes, tiny prices', loadComponent: () => import('./pages/home').then((m) => m.Home) },
  { path: 'shop', title: 'Shop · Mzansi Threads', loadComponent: () => import('./pages/shop').then((m) => m.Shop) },
  { path: 'product/:id', title: 'Mzansi Threads', loadComponent: () => import('./pages/product').then((m) => m.ProductPage) },
  { path: 'account', title: 'Sign in · Mzansi Threads', loadComponent: () => import('./pages/account').then((m) => m.Account) },
  { path: 'wishlist', title: 'Wishlist · Mzansi Threads', loadComponent: () => import('./pages/misc').then((m) => m.Wishlist) },
  { path: 'help', title: 'Help · Mzansi Threads', loadComponent: () => import('./pages/misc').then((m) => m.Help) },
  { path: 'checkout', title: 'Checkout · Mzansi Threads', canActivate: [signedInGuard], loadComponent: () => import('./pages/checkout').then((m) => m.Checkout) },
  { path: 'orders', title: 'My orders · Mzansi Threads', canActivate: [signedInGuard], loadComponent: () => import('./pages/orders').then((m) => m.Orders) },
  { path: 'orders/:id', title: 'Order · Mzansi Threads', canActivate: [signedInGuard], loadComponent: () => import('./pages/orders').then((m) => m.OrderDetail) },
  { path: 'admin', title: 'Dashboard · Mzansi Threads', canActivate: [adminGuard], loadComponent: () => import('./pages/admin').then((m) => m.Admin) },
  { path: '**', title: 'Not found · Mzansi Threads', loadComponent: () => import('./pages/misc').then((m) => m.NotFound) },
];
