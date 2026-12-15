/** Profil de l'utilisateur connecté, tel que le store le conserve. */
export interface UserProfile {
  id: string;
  login: string;
  email: string;
  nom: string;
}

/** Forme de la tranche `auth` du store NGXS. */
export interface AuthStateModel {
  user: UserProfile | null;
  /** JWT émis par l'API au login, ajouté par `authInterceptor` à chaque requête vers l'API. */
  accessToken: string | null;
  /** JWT de longue durée, échangé contre un nouvel `accessToken` quand celui-ci a expiré. */
  refreshToken: string | null;
  isAuthenticated: boolean;
}
