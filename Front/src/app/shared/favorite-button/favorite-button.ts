import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Store } from '@ngxs/store';
import { Pollution } from '../../models/pollution';
import { Toaster } from '../../services/toaster';
import { ToggleFavorite } from '../states/favorites/favorites.actions';
import { FavoritesState } from '../states/favorites/favorites.state';

/**
 * Bouton étoile qui ajoute ou retire une pollution des favoris.
 * Son statut (étoile pleine / vide) est dérivé du sélecteur mémorisé `favoriteIds` : tous les
 * boutons affichant la même pollution se mettent à jour ensemble, où qu'ils soient dans l'écran.
 */
@Component({
  selector: 'app-favorite-button',
  standalone: true,
  templateUrl: './favorite-button.html',
  styleUrl: './favorite-button.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoriteButton {
  private readonly store = inject(Store);
  private readonly toaster = inject(Toaster);

  readonly pollution = input.required<Pollution>();
  /** Affiche un libellé à côté de l'étoile (écran de détail) ; sinon l'étoile seule. */
  readonly withLabel = input(false);

  private readonly favoriteIds = this.store.selectSignal(FavoritesState.favoriteIds);

  protected readonly isFavorite = computed(() =>
    this.favoriteIds().has(String(this.pollution().id)),
  );

  protected readonly label = computed(() =>
    this.isFavorite() ? 'Retirer des favoris' : 'Ajouter aux favoris',
  );

  protected toggle(): void {
    const pollution = this.pollution();
    const wasFavorite = this.isFavorite();

    this.store.dispatch(new ToggleFavorite(pollution));

    this.toaster.show(
      wasFavorite
        ? `« ${pollution.title} » a été retirée de vos favoris.`
        : `« ${pollution.title} » a été ajoutée à vos favoris.`,
      wasFavorite ? 'info' : 'success',
    );
  }
}
