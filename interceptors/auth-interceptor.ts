import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth';
import { ToastService } from '../services/toast.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const toastService = inject(ToastService);

  const token = authService.getToken();

  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (req.url.includes('/auth/login')) {
        return throwError(() => error);
      }

      if (error.status === 401 || error.status === 403) {
        if (authService.markSessionExpiredNotified()) {
          toastService.show('Sua sessão expirou. Faça login novamente.', 'warning');
        }
        authService.logout();
      }

      return throwError(() => error);
    })
  );
};
