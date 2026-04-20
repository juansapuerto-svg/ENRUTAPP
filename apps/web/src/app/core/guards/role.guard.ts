import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const allowedRoles: UserRole[] = route.data['roles'] ?? [];
  const userRole = authService.user()?.role;

  if (!userRole || (allowedRoles.length > 0 && !allowedRoles.includes(userRole))) {
    router.navigate([authService.getRedirectUrlByRole()]);
    return false;
  }
  return true;
};
