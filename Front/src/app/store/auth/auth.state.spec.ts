import { TestBed } from '@angular/core/testing';
import { Store, provideStore } from '@ngxs/store';
import { withNgxsStoragePlugin } from '@ngxs/storage-plugin';

import { AuthSession } from '../../models/user';
import { Login, Logout } from './auth.actions';
import { AuthState } from './auth.state';

describe('AuthState', () => {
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

  /** Crée un store neuf, configuré comme dans `app.config.ts` (simule un chargement de page). */
  function createStore(): Store {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideStore([AuthState], withNgxsStoragePlugin({ keys: ['auth'] }))],
    });
    return TestBed.inject(Store);
  }

  afterEach(() => localStorage.clear());

  it('démarre déconnecté', () => {
    const store = createStore();

    expect(store.selectSnapshot(AuthState.isAuthenticated)).toBe(false);
    expect(store.selectSnapshot(AuthState.user)).toBeNull();
    expect(store.selectSnapshot(AuthState.token)).toBeNull();
    expect(store.selectSnapshot(AuthState.username)).toBeNull();
  });

  it("Login enregistre le profil et le JWT renvoyés par l'API", () => {
    const store = createStore();

    store.dispatch(new Login(session));

    expect(store.selectSnapshot(AuthState.isAuthenticated)).toBe(true);
    expect(store.selectSnapshot(AuthState.token)).toBe('jwt-de-test');
    expect(store.selectSnapshot(AuthState.username)).toBe('Marie Dupont');
    expect(store.selectSnapshot(AuthState.user)).toEqual({
      id: 'u-1',
      login: 'mdupont',
      email: 'marie@exemple.fr',
      nom: 'Marie Dupont',
    });
  });

  it("Logout remet l'état initial", () => {
    const store = createStore();
    store.dispatch(new Login(session));

    store.dispatch(new Logout());

    expect(store.snapshot().auth).toEqual({ user: null, token: null, isAuthenticated: false });
  });

  it('survit à un rechargement grâce au localStorage, puis oublie tout à la déconnexion', () => {
    createStore().dispatch(new Login(session));
    expect(JSON.parse(localStorage.getItem('auth')!)).toMatchObject({
      isAuthenticated: true,
      token: 'jwt-de-test',
    });

    const reloaded = createStore();
    expect(reloaded.selectSnapshot(AuthState.username)).toBe('Marie Dupont');
    expect(reloaded.selectSnapshot(AuthState.token)).toBe('jwt-de-test');

    reloaded.dispatch(new Logout());
    expect(createStore().selectSnapshot(AuthState.isAuthenticated)).toBe(false);
  });

  it("ne considère pas connectée une session enregistrée avant l'arrivée du JWT", () => {
    localStorage.setItem(
      'auth',
      JSON.stringify({ user: { id: 1, email: 'a@b.fr', nom: 'A B' }, isAuthenticated: true }),
    );

    expect(createStore().selectSnapshot(AuthState.isAuthenticated)).toBe(false);
  });
});
