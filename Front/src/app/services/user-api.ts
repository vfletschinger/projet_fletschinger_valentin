import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthSession, LoginRequest, User, UserRequest } from '../models/user';
import { readableErrors } from '../shared/readable-errors';

const FALLBACK_MESSAGES = {
  401: 'Login ou mot de passe incorrect.',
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

  /**
   * L'API vérifie les identifiants et renvoie le compte dans le corps, le JWT dans l'en-tête
   * `Authorization: Bearer <token>` : `observe: 'response'` donne accès à ces en-têtes.
   */
  login(credentials: LoginRequest): Observable<AuthSession> {
    return this.http
      .post<User>(`${this.endpoint}/login`, credentials, { observe: 'response' })
      .pipe(
        readableErrors(FALLBACK_MESSAGES),
        map((response) => {
          const token = bearerToken(response.headers.get('Authorization'));
          if (!token || !response.body) {
            throw new Error("Connexion impossible : l'API n'a pas renvoyé de jeton.");
          }
          return { user: response.body, token };
        }),
      );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`).pipe(readableErrors(FALLBACK_MESSAGES));
  }
}

/** Extrait le jeton d'un en-tête `Bearer <token>` (null si l'en-tête est absent ou mal formé). */
function bearerToken(header: string | null): string | null {
  return /^Bearer\s+(\S+)$/i.exec(header ?? '')?.[1] ?? null;
}
