import { AuthSession } from '../../models/user';

/**
 * Actions de la tranche `auth`. Une action décrit un événement ; c'est `AuthState` qui décide
 * comment l'état change en réponse. Le `type` est l'identifiant affiché dans Redux DevTools.
 */

/** L'API a validé les identifiants : elle a renvoyé le compte et ses JWT. */
export class Login {
  static readonly type = '[Auth] Login';
  constructor(public readonly payload: AuthSession) {}
}

/** L'API a échangé le refresh token contre un nouvel access token. */
export class RefreshAccessToken {
  static readonly type = '[Auth] Refresh Access Token';
  constructor(public readonly accessToken: string) {}
}

/** L'utilisateur se déconnecte, ou sa session ne peut plus être renouvelée. */
export class Logout {
  static readonly type = '[Auth] Logout';
}
