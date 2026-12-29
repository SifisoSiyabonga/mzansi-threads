import { Routes } from '@angular/router';
import { adminGuard, signedInGuard } from './core/guards';

export const routes: Routes = [
  { path: '', title: 'Siya Threads · Good clothes, tiny prices', loadComponent: () => import('./pages/home').then((m) => m.Home) },
  { path: 'shop', title: 'Shop · Siya Threads', loadComponent: () => import('./pages/shop').then((m) => m.Shop) },
  { path: 'product/:id', title: 'Siya Threads', loadComponent: () => import('./pages/product').then((m) => m.ProductPage) },
  { path: 'account', title: 'Sign in · Siya Threads', loadComponent: () => import('./pages/account').then((m) => m.Account) },
  { path: 'wishlist', title: 'Wishlist · Siya Threads', loadComponent: () => import('./pages/misc').then((m) => m.Wishlist) },
  { path: 'help', title: 'Help · Siya Threads', loadComponent: () => import('./pages/misc').then((m) => m.Help) },
  { path: 'checkout', title: 'Checkout · Siya Threads', canActivate: [signedInGuard], loadComponent: () => import('./pages/checkout').then((m) => m.Checkout) },
  { path: 'orders', title: 'My orders · Siya Threads', canActivate: [signedInGuard], loadComponent: () => import('./pages/orders').then((m) => m.Orders) },
  { path: 'orders/:id', title: 'Order · Siya Threads', canActivate: [signedInGuard], loadComponent: () => import('./pages/orders').then((m) => m.OrderDetail) },
  { path: 'admin', title: 'Dashboard · Siya Threads', canActivate: [adminGuard], loadComponent: () => import('./pages/admin').then((m) => m.Admin) },
  { path: '**', title: 'Not found · Siya Threads', loadComponent: () => import('./pages/misc').then((m) => m.NotFound) },
];
