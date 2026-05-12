import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth';
import { ToastService } from '../services/toast.service';

export const AuthGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  if (!authService.isAuthenticated()) {
    router.navigate(['/login'], { queryParams: { returnUrl: state.url }});
    return false;
  }

  const requiredRoles = route.data['roles'] as Array<string>;

  if (requiredRoles && requiredRoles.length > 0) {
    const hasPermission = authService.hasAnyRole(requiredRoles);

    if (!hasPermission) {
      toastService.show('Acesso negado: Você não tem permissão.', 'danger');
      router.navigate(['/inicio']);
      return false;
    }
  }

  return true;
};
