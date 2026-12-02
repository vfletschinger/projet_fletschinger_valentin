import { Pollution } from '../../../models/pollution';

/**
 * Actions de la tranche `favorites`. Chaque action décrit une intention de l'utilisateur ;
 * c'est `FavoritesState` qui décide comment la liste change en réponse.
 */

/** Épingle une pollution (ignorée si elle est déjà en favori). */
export class AddFavorite {
  static readonly type = '[Favorites] Add';
  constructor(public readonly pollution: Pollution) {}
}

/** Retire la pollution portant cet identifiant (sans effet si elle n'est pas en favori). */
export class RemoveFavorite {
  static readonly type = '[Favorites] Remove';
  constructor(public readonly pollutionId: number | string) {}
}

/** Vide intégralement la liste des favoris. */
export class ClearFavorites {
  static readonly type = '[Favorites] Clear';
}

/** Ajoute la pollution si elle n'est pas en favori, la retire sinon. */
export class ToggleFavorite {
  static readonly type = '[Favorites] Toggle';
  constructor(public readonly pollution: Pollution) {}
}
