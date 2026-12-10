import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { Pollution } from '../../../models/pollution';
import {
  AddFavorite,
  ClearFavorites,
  RemoveFavorite,
  SyncFavorites,
  ToggleFavorite,
  UpdateFavorite,
} from './favorites.actions';

/** Forme de la tranche `favorites` du store NGXS. */
export interface FavoritesStateModel {
  items: Pollution[];
}

const DEFAULTS: FavoritesStateModel = { items: [] };

/** Les identifiants peuvent arriver en `number` ou en `string` : on les compare sous forme de texte. */
const sameId = (pollution: Pollution, id: number | string): boolean =>
  String(pollution.id) === String(id);

/** Compare deux pollutions champ par champ (le modèle est plat : une comparaison simple suffit). */
function samePollution(a: Pollution, b: Pollution): boolean {
  const keys = Object.keys(a) as (keyof Pollution)[];
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

/**
 * Remplace chaque favori par sa version fraîche, s'il en existe une dans `fresh` et qu'elle diffère.
 * Renvoie le tableau d'origine (même référence) si rien n'a changé, sinon un nouveau tableau.
 */
function refreshItems(items: Pollution[], fresh: readonly Pollution[]): Pollution[] {
  const freshById = new Map(fresh.map((pollution) => [String(pollution.id), pollution]));
  let changed = false;

  const next = items.map((item) => {
    const update = freshById.get(String(item.id));
    if (!update || samePollution(update, item)) {
      return item;
    }
    changed = true;
    return update;
  });

  return changed ? next : items;
}

/**
 * Tranche `favorites` du store : les pollutions épinglées par l'utilisateur.
 * Elle est recopiée dans le localStorage par `withNgxsStoragePlugin({ keys: [..., 'favorites'] })`
 * (voir `app.config.ts`) et relue au démarrage, ce qui la fait survivre à un F5.
 *
 * Chaque favori est une copie de la pollution : `UpdateFavorite` et `SyncFavorites` la remettent à
 * jour quand une version plus récente passe par l'application (modification, chargement API).
 *
 * Aucun handler ne modifie le tableau existant : chaque écriture produit un nouveau tableau
 * (spread, `filter`), ce qui permet aux sélecteurs mémorisés de détecter le changement.
 */
@State<FavoritesStateModel>({
  name: 'favorites',
  defaults: DEFAULTS,
})
@Injectable()
export class FavoritesState {
  // --- Sélecteurs (lecture) : mémorisés, ils ne se recalculent que si l'état `favorites` change. ---

  @Selector()
  static favorites(state: FavoritesStateModel): Pollution[] {
    return state.items;
  }

  /** Nombre de favoris, affiché dans le badge de la barre de navigation. */
  @Selector()
  static countFavorites(state: FavoritesStateModel): number {
    return state.items.length;
  }

  /** Identifiants des favoris : permet à chaque bouton étoile de connaître son statut en O(1). */
  @Selector()
  static favoriteIds(state: FavoritesStateModel): ReadonlySet<string> {
    return new Set(state.items.map(({ id }) => String(id)));
  }

  // --- Handlers d'actions (écriture) : le seul endroit où l'état `favorites` est modifié. ---

  @Action(AddFavorite)
  add(ctx: StateContext<FavoritesStateModel>, { pollution }: AddFavorite): void {
    const { items } = ctx.getState();
    if (items.some((item) => sameId(item, pollution.id))) {
      return; // Déjà en favori : pas de doublon.
    }
    ctx.setState({ items: [...items, pollution] });
  }

  @Action(RemoveFavorite)
  remove(ctx: StateContext<FavoritesStateModel>, { pollutionId }: RemoveFavorite): void {
    const { items } = ctx.getState();
    if (!items.some((item) => sameId(item, pollutionId))) {
      return; // Rien à retirer : on évite de produire un nouvel état identique.
    }
    ctx.setState({ items: items.filter((item) => !sameId(item, pollutionId)) });
  }

  @Action(ClearFavorites)
  clear(ctx: StateContext<FavoritesStateModel>): void {
    ctx.setState(DEFAULTS);
  }

  @Action(UpdateFavorite)
  update(ctx: StateContext<FavoritesStateModel>, { pollution }: UpdateFavorite): void {
    this.sync(ctx, new SyncFavorites([pollution]));
  }

  @Action(SyncFavorites)
  sync(ctx: StateContext<FavoritesStateModel>, { pollutions }: SyncFavorites): void {
    const { items } = ctx.getState();
    const next = refreshItems(items, pollutions);
    if (next !== items) {
      ctx.setState({ items: next }); // Pas de nouvel état (ni d'écriture localStorage) inutile.
    }
  }

  @Action(ToggleFavorite)
  toggle(ctx: StateContext<FavoritesStateModel>, { pollution }: ToggleFavorite): void {
    const isFavorite = ctx.getState().items.some((item) => sameId(item, pollution.id));
    if (isFavorite) {
      this.remove(ctx, new RemoveFavorite(pollution.id));
    } else {
      this.add(ctx, new AddFavorite(pollution));
    }
  }
}
