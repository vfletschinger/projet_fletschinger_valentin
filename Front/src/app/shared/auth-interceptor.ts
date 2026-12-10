import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Logout } from '../store/auth/auth.actions';
import { AuthState } from '../store/auth/auth.state';

const LOGIN_PAGE = '/connexion';

/** Routes de l'API ouvertes sans jeton : la connexion et l'inscription. */
function isPublicRoute(req: HttpRequest<unknown>): boolean {
  const path = req.url.slice(environment.apiBaseUrl.length);
  return path === '/users/login' || (req.method === 'POST' && path === '/users');
}

/**
 * Centralise l'authentification des appels à l'API : ajoute `Authorization: Bearer <token>` à
 * chaque requête vers une route protégée, et ferme la session si l'API répond 401 (jeton expiré ou
 * invalide) en renvoyant vers la connexion, qui ramènera ensuite à la page en cours.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl) || isPublicRoute(req)) {
    return next(req);
  }

  const store = inject(Store);
  const router = inject(Router);
  const token = store.selectSnapshot(AuthState.token);

  const authorized = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authorized).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        store.dispatch(new Logout());
        const returnUrl = router.url.startsWith(LOGIN_PAGE) ? undefined : router.url;
        router.navigate([LOGIN_PAGE], { queryParams: { returnUrl } });
      }
      return throwError(() => error);
    }),
  );
};
