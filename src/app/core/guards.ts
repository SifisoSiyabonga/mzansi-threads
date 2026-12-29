import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// Note: inject() must run before the first await, while Angular is still setting up the guard.

/** Pages that need an account (checkout, orders): send visitors to sign in, then bring them back. */
export const signedInGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();
  if (auth.user()) return true;
  return router.createUrlTree(['/account'], { queryParams: { next: state.url } });
};

/** The admin dashboard: shop owners only. (Firestore rules block everyone else anyway.) */
export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();
  return auth.isAdmin() ? true : router.createUrlTree(['/']);
};
