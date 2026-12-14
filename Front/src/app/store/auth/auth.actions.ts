import { AuthSession } from '../../models/user';

/**
 * Actions de la tranche `auth`. Une action décrit un événement ; c'est `AuthState` qui décide
 * comment l'état change en réponse. Le `type` est l'identifiant affiché dans Redux DevTools.
 */

/** L'API a validé les identifiants : elle a renvoyé le compte et son JWT. */
export class Login {
  static readonly type = '[Auth] Login';
  constructor(public readonly payload: AuthSession) {}
}

/** L'utilisateur se déconnecte, ou l'API a refusé le jeton (expiré ou invalide). */
export class Logout {
  static readonly type = '[Auth] Logout';
}
