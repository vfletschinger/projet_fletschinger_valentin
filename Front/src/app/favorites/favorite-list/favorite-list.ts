import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Store } from '@ngxs/store';
import { filter } from 'rxjs';
import { Confirmation } from '../../services/confirmation';
import { Toaster } from '../../services/toaster';
import { FavoriteButton } from '../../shared/favorite-button/favorite-button';
import { HighlightPollutionDirective } from '../../shared/highlight-pollution-directive';
import { PollutionLevelPipe } from '../../shared/pollution-level-pipe';
import { ClearFavorites } from '../../shared/states/favorites/favorites.actions';
import { FavoritesState } from '../../shared/states/favorites/favorites.state';

/** Page « Mes favoris » : les pollutions épinglées, lues directement dans le store. */
@Component({
  selector: 'app-favorite-list',
  standalone: true,
  imports: [RouterLink, DatePipe, PollutionLevelPipe, HighlightPollutionDirective, FavoriteButton],
  templateUrl: './favorite-list.html',
  styleUrl: './favorite-list.css',
  // Tout l'affichage dépend de signaux issus du store.
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoriteList {
  private readonly store = inject(Store);
  private readonly confirmation = inject(Confirmation);
  private readonly toaster = inject(Toaster);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly favorites = this.store.selectSignal(FavoritesState.favorites);
  protected readonly count = this.store.selectSignal(FavoritesState.countFavorites);

  protected clear(): void {
    const count = this.count();

    this.confirmation
      .ask({
        title: 'Vider tous vos favoris ?',
        message: `${count} signalement(s) seront retirés de vos favoris. Les signalements eux-mêmes ne sont pas supprimés.`,
        confirmLabel: 'Vider mes favoris',
        danger: true,
      })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.store.dispatch(new ClearFavorites());
        this.toaster.show('Vos favoris ont été vidés.');
      });
  }
}
