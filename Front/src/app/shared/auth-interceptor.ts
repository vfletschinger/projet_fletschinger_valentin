import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { UserApi } from '../services/user-api';
import { Logout, RefreshAccessToken } from '../store/auth/auth.actions';
import { AuthState } from '../store/auth/auth.state';

const LOGIN_PAGE = '/login';

const PUBLIC_AUTH_ROUTES = ['/auth/login', '/auth/refresh'];

/** Routes de l'API ouvertes sans jeton : la connexion, son renouvellement et l'inscription. */
function isPublicRoute(req: HttpRequest<unknown>): boolean {
  const path = req.url.slice(environment.apiBaseUrl.length);
  return PUBLIC_AUTH_ROUTES.includes(path) || (req.method === 'POST' && path === '/users');
}

function withBearer(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

function isUnauthorized(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 401;
}

/**
 * Centralise l'authentification des appels à l'API : ajoute `Authorization: Bearer <token>` à
 * chaque requête vers une route protégée. Si l'API répond 401 (jeton expiré), l'access token est
 * renouvelé grâce au refresh token et la requête est rejouée. Si le refresh token est refusé à son
 * tour, la session est fermée et l'utilisateur renvoyé vers la connexion, puis vers sa page.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl) || isPublicRoute(req)) {
    return next(req);
  }

  const store = inject(Store);
  const router = inject(Router);
  const userApi = inject(UserApi);

  const closeSession = (): void => {
    store.dispatch(new Logout());
    const returnUrl = router.url.startsWith(LOGIN_PAGE) ? undefined : router.url;
    router.navigate([LOGIN_PAGE], { queryParams: { returnUrl } });
  };

  return next(withBearer(req, store.selectSnapshot(AuthState.accessToken))).pipe(
    catchError((error: unknown) => {
      if (!isUnauthorized(error)) {
        return throwError(() => error);
      }

      const refreshToken = store.selectSnapshot(AuthState.refreshToken);
      if (!refreshToken) {
        closeSession();
        return throwError(() => error);
      }

      return userApi.refresh(refreshToken).pipe(
        catchError((refreshError: unknown) => {
          // Une simple coupure réseau ne doit pas déconnecter l'utilisateur.
          if (isUnauthorized(refreshError)) {
            closeSession();
          }
          return throwError(() => refreshError);
        }),
        switchMap(({ accessToken }) => {
          store.dispatch(new RefreshAccessToken(accessToken));
          return next(withBearer(req, accessToken));
        }),
      );
    }),
  );
};
