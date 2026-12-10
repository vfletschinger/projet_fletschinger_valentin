import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { Login, Logout } from './auth.actions';
import { AuthStateModel, UserProfile } from './auth.model';

const DEFAULTS: AuthStateModel = { user: null, token: null, isAuthenticated: false };

/**
 * Tranche `auth` du store : seule source de vérité sur l'utilisateur connecté et son JWT.
 * Elle est recopiée dans le localStorage par `withNgxsStoragePlugin({ keys: ['auth'] })`
 * (voir `app.config.ts`) et relue au démarrage, ce qui la fait survivre à un F5.
 */
@State<AuthStateModel>({
  name: 'auth',
  defaults: DEFAULTS,
})
@Injectable()
export class AuthState {
  // --- Sélecteurs (lecture) : mémorisés, ils ne se recalculent que si l'état `auth` change. ---

  @Selector()
  static user(state: AuthStateModel): UserProfile | null {
    return state.user;
  }

  @Selector()
  static token(state: AuthStateModel): string | null {
    return state.token ?? null;
  }

  @Selector()
  static isAuthenticated(state: AuthStateModel): boolean {
    // Sans jeton, l'API refuserait toutes les routes protégées : la session n'est pas ouverte
    // (cas d'un état persisté avant l'arrivée du JWT).
    return state.isAuthenticated && !!state.token;
  }

  @Selector()
  static username(state: AuthStateModel): string | null {
    return state.user?.nom ?? null;
  }

  // --- Handlers d'actions (écriture) : le seul endroit où l'état `auth` est modifié. ---

  @Action(Login)
  login(ctx: StateContext<AuthStateModel>, { payload: { user, token } }: Login): void {
    ctx.setState({
      user: {
        id: user.id,
        login: user.login,
        email: user.email,
        nom: `${user.firstName} ${user.lastName}`,
      },
      token,
      isAuthenticated: true,
    });
  }

  @Action(Logout)
  logout(ctx: StateContext<AuthStateModel>): void {
    ctx.setState(DEFAULTS);
  }
}
