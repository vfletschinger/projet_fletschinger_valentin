import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { Login, Logout, RefreshAccessToken } from './auth.actions';
import { AuthStateModel, UserProfile } from './auth.model';

const DEFAULTS: AuthStateModel = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
};

/**
 * Tranche `auth` du store : seule source de vérité sur l'utilisateur connecté et ses JWT.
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
  static accessToken(state: AuthStateModel): string | null {
    return state.accessToken ?? null;
  }

  @Selector()
  static refreshToken(state: AuthStateModel): string | null {
    return state.refreshToken ?? null;
  }

  @Selector()
  static isAuthenticated(state: AuthStateModel): boolean {
    // Sans jeton, l'API refuserait toutes les routes protégées : la session n'est pas ouverte
    // (cas d'un état persisté avant l'arrivée du JWT).
    return state.isAuthenticated && !!state.accessToken;
  }

  @Selector()
  static username(state: AuthStateModel): string | null {
    return state.user?.nom ?? null;
  }

  // --- Handlers d'actions (écriture) : le seul endroit où l'état `auth` est modifié. ---

  @Action(Login)
  login(
    ctx: StateContext<AuthStateModel>,
    { payload: { user, accessToken, refreshToken } }: Login,
  ): void {
    ctx.setState({
      user: {
        id: user.id,
        login: user.login,
        email: user.email,
        nom: `${user.firstName} ${user.lastName}`,
      },
      accessToken,
      refreshToken,
      isAuthenticated: true,
    });
  }

  @Action(RefreshAccessToken)
  refreshAccessToken(ctx: StateContext<AuthStateModel>, { accessToken }: RefreshAccessToken): void {
    // L'utilisateur a pu se déconnecter pendant l'appel : on ne remet pas de jeton dans le store.
    if (ctx.getState().isAuthenticated) {
      ctx.patchState({ accessToken });
    }
  }

  @Action(Logout)
  logout(ctx: StateContext<AuthStateModel>): void {
    ctx.setState(DEFAULTS);
  }
}
