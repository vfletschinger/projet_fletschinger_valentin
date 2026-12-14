import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Store, provideStore } from '@ngxs/store';

import { environment } from '../../environments/environment';
import { AuthSession } from '../models/user';
import { Login } from '../store/auth/auth.actions';
import { AuthState } from '../store/auth/auth.state';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  const api = environment.apiBaseUrl;
  const session: AuthSession = {
    user: {
      id: 'u-1',
      login: 'mdupont',
      lastName: 'Dupont',
      firstName: 'Marie',
      email: 'marie@exemple.fr',
      createdAt: '2026-10-15T10:00:00.000Z',
    },
    token: 'jwt-de-test',
  };

  let http: HttpClient;
  let backend: HttpTestingController;
  let store: Store;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        provideStore([AuthState]),
      ],
    });

    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    store = TestBed.inject(Store);
  });

  afterEach(() => backend.verify());

  it('ajoute le JWT du store aux requêtes vers une route protégée', () => {
    store.dispatch(new Login(session));

    http.get(`${api}/pollutions`).subscribe();

    const request = backend.expectOne(`${api}/pollutions`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer jwt-de-test');
    request.flush([]);
  });

  it("n'ajoute rien sans session ouverte", () => {
    http.get(`${api}/pollutions`).subscribe();

    const request = backend.expectOne(`${api}/pollutions`);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });

  it("laisse sans jeton la connexion, l'inscription et les autres domaines", () => {
    store.dispatch(new Login(session));

    http.post(`${api}/users/login`, {}).subscribe();
    http.post(`${api}/users`, {}).subscribe();
    http.get('https://ailleurs.example/data').subscribe();

    for (const url of [`${api}/users/login`, `${api}/users`, 'https://ailleurs.example/data']) {
      const request = backend.expectOne(url);
      expect(request.request.headers.has('Authorization')).toBe(false);
      request.flush({});
    }
  });

  it('protège la liste des utilisateurs, qui partage pourtant son URL avec l’inscription', () => {
    store.dispatch(new Login(session));

    http.get(`${api}/users`).subscribe();

    const request = backend.expectOne(`${api}/users`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer jwt-de-test');
    request.flush([]);
  });

  it('ferme la session et renvoie vers la connexion quand l’API refuse le jeton', () => {
    store.dispatch(new Login(session));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    let status: number | undefined;

    http.get(`${api}/pollutions`).subscribe({ error: (error) => (status = error.status) });
    backend
      .expectOne(`${api}/pollutions`)
      .flush({ message: 'Votre session a expiré.' }, { status: 401, statusText: 'Unauthorized' });

    expect(store.selectSnapshot(AuthState.isAuthenticated)).toBe(false);
    expect(store.selectSnapshot(AuthState.token)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/connexion'], { queryParams: { returnUrl: '/' } });
    // L'erreur est relayée : l'écran appelant peut toujours afficher le message.
    expect(status).toBe(401);
  });

  it('laisse passer les autres erreurs sans toucher à la session', () => {
    store.dispatch(new Login(session));

    http.get(`${api}/pollutions/x`).subscribe({ error: () => undefined });
    backend.expectOne(`${api}/pollutions/x`).flush(null, { status: 404, statusText: 'Not Found' });

    expect(store.selectSnapshot(AuthState.isAuthenticated)).toBe(true);
  });
});
