import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { Store, provideStore } from '@ngxs/store';

import { AuthSession } from '../models/user';
import { Login } from '../store/auth/auth.actions';
import { AuthState } from '../store/auth/auth.state';
import { guestGuard } from './guest-guard';

describe('guestGuard', () => {
  const session: AuthSession = {
    user: {
      id: 'u-1',
      login: 'mdupont',
      lastName: 'Dupont',
      firstName: 'Marie',
      email: 'marie@exemple.fr',
      createdAt: '2026-10-15T10:00:00.000Z',
    },
    accessToken: 'jwt-de-test',
    refreshToken: 'refresh-de-test',
  };

  const run = () =>
    TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, { url: '/login' } as RouterStateSnapshot),
    );

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideStore([AuthState])],
    });
  });

  it('laisse passer un visiteur', () => {
    expect(run()).toBe(true);
  });

  it('renvoie un utilisateur déjà connecté vers la liste', () => {
    TestBed.inject(Store).dispatch(new Login(session));

    const result = run() as UrlTree;

    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/pollutions');
  });
});
