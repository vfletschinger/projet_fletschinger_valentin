import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideStore } from '@ngxs/store';
import { withNgxsReduxDevtoolsPlugin } from '@ngxs/devtools-plugin';
import { withNgxsStoragePlugin } from '@ngxs/storage-plugin';

import { routes } from './app.routes';
import { pollutionApiMockInterceptor } from './services/pollution-api-mock';
import { userApiMockInterceptor } from './services/user-api-mock';
import { authInterceptor } from './shared/auth-interceptor';
import { AuthState } from './store/auth/auth.state';
import { FavoritesState } from './shared/states/favorites/favorites.state';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      // `authInterceptor` passe en premier : il ajoute le Bearer avant que la requête parte vers
      // l'API (ou vers les mocks, qui répondent à sa place).
      withInterceptors([
        authInterceptor,
        ...(environment.useApiMock ? [userApiMockInterceptor, pollutionApiMockInterceptor] : []),
      ]),
    ),
    provideStore(
      [AuthState, FavoritesState],
      // Recopie les tranches `auth` et `favorites` dans le localStorage et les relit au démarrage
      // (elles survivent au F5 et à la fermeture du navigateur).
      withNgxsStoragePlugin({ keys: ['auth', 'favorites'] }),
      // Branche le store sur l'extension Redux DevTools, en développement uniquement.
      withNgxsReduxDevtoolsPlugin({ disabled: !isDevMode() }),
    ),
  ],
};
