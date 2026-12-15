import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthSession, LoginRequest, RefreshResponse, User, UserRequest } from '../models/user';
import { readableErrors } from '../shared/readable-errors';

const FALLBACK_MESSAGES = {
  401: 'Email ou mot de passe incorrect.',
  404: "Cet utilisateur n'existe pas ou a été supprimé.",
  409: 'Ce login ou cet email est déjà utilisé.',
};

@Injectable({ providedIn: 'root' })
export class UserApi {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/users`;

  getAll(): Observable<User[]> {
    return this.http.get<User[]>(this.endpoint).pipe(readableErrors(FALLBACK_MESSAGES));
  }

  create(request: UserRequest): Observable<User> {
    return this.http.post<User>(this.endpoint, request).pipe(readableErrors(FALLBACK_MESSAGES));
  }

  /** L'API vérifie les identifiants et renvoie les deux JWT avec le compte. */
  login(credentials: LoginRequest): Observable<AuthSession> {
    return this.http
      .post<AuthSession>(`${environment.apiBaseUrl}/auth/login`, credentials)
      .pipe(readableErrors(FALLBACK_MESSAGES));
  }

  /** Pas de `readableErrors` ici : `authInterceptor` a besoin du statut HTTP de l'erreur. */
  refresh(refreshToken: string): Observable<RefreshResponse> {
    return this.http.post<RefreshResponse>(`${environment.apiBaseUrl}/auth/refresh`, {
      refreshToken,
    });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`).pipe(readableErrors(FALLBACK_MESSAGES));
  }
}
