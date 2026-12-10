import { TestBed } from '@angular/core/testing';
import { Store, provideStore } from '@ngxs/store';
import { withNgxsStoragePlugin } from '@ngxs/storage-plugin';

import { Pollution } from '../../../models/pollution';
import {
  AddFavorite,
  ClearFavorites,
  RemoveFavorite,
  SyncFavorites,
  ToggleFavorite,
  UpdateFavorite,
} from './favorites.actions';
import { FavoritesState } from './favorites.state';

describe('FavoritesState', () => {
  const pollution = (id: string, title = `Pollution ${id}`): Pollution => ({
    id,
    title,
    type: 'Plastique',
    description: 'Description',
    observedAt: '2026-10-01',
    place: 'Paris',
    latitude: null,
    longitude: null,
    photoUrl: '',
    dangerIndex: 10,
  });
  const p1 = pollution('1');
  const p2 = pollution('2');

  /** Crée un store neuf, configuré comme dans `app.config.ts` (simule un chargement de page). */
  function createStore(): Store {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideStore([FavoritesState], withNgxsStoragePlugin({ keys: ['favorites'] }))],
    });
    return TestBed.inject(Store);
  }

  const ids = (store: Store) => store.selectSnapshot(FavoritesState.favorites).map(({ id }) => id);

  afterEach(() => localStorage.clear());

  it('démarre sans favori', () => {
    const store = createStore();

    expect(store.selectSnapshot(FavoritesState.favorites)).toEqual([]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(0);
  });

  it('AddFavorite ajoute une pollution sans créer de doublon', () => {
    const store = createStore();

    store.dispatch(new AddFavorite(p1));
    store.dispatch(new AddFavorite(p2));
    store.dispatch(new AddFavorite({ ...p1, title: 'Autre copie' }));

    expect(ids(store)).toEqual(['1', '2']);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(2);
    expect(store.selectSnapshot(FavoritesState.favoriteIds)).toEqual(new Set(['1', '2']));
  });

  it('RemoveFavorite retire la pollution, que son id soit une chaîne ou un nombre', () => {
    const store = createStore();
    store.dispatch([new AddFavorite(p1), new AddFavorite(p2)]);

    store.dispatch(new RemoveFavorite(1));
    expect(ids(store)).toEqual(['2']);

    store.dispatch(new RemoveFavorite('2'));
    expect(ids(store)).toEqual([]);
  });

  it('ToggleFavorite bascule selon la présence de la pollution', () => {
    const store = createStore();

    store.dispatch(new ToggleFavorite(p1));
    expect(ids(store)).toEqual(['1']);

    store.dispatch(new ToggleFavorite(p1));
    expect(ids(store)).toEqual([]);
  });

  it('ClearFavorites vide la liste', () => {
    const store = createStore();
    store.dispatch([new AddFavorite(p1), new AddFavorite(p2)]);

    store.dispatch(new ClearFavorites());

    expect(store.snapshot().favorites).toEqual({ items: [] });
  });

  it('UpdateFavorite remplace la copie stockée par la version à jour', () => {
    const store = createStore();
    store.dispatch([new AddFavorite(p1), new AddFavorite(p2)]);

    store.dispatch(new UpdateFavorite({ ...p1, title: 'Titre modifié', dangerIndex: 150 }));

    const [first, second] = store.selectSnapshot(FavoritesState.favorites);
    expect(first).toMatchObject({ id: '1', title: 'Titre modifié', dangerIndex: 150 });
    expect(second).toBe(p2);
  });

  it("UpdateFavorite n'ajoute pas une pollution qui n'est pas en favori", () => {
    const store = createStore();
    store.dispatch(new AddFavorite(p1));

    store.dispatch(new UpdateFavorite(p2));

    expect(ids(store)).toEqual(['1']);
  });

  it('SyncFavorites rafraîchit les favoris présents dans la liste, sans toucher aux autres', () => {
    const store = createStore();
    store.dispatch([new AddFavorite(p1), new AddFavorite(p2)]);

    store.dispatch(
      new SyncFavorites([pollution('3'), { ...p2, title: 'Sacs déplacés' }, pollution('4')]),
    );

    expect(store.selectSnapshot(FavoritesState.favorites).map(({ title }) => title)).toEqual([
      'Pollution 1',
      'Sacs déplacés',
    ]);
  });

  it("SyncFavorites ne produit pas de nouvel état quand rien n'a changé", () => {
    const store = createStore();
    store.dispatch(new AddFavorite(p1));
    const before = store.selectSnapshot(FavoritesState.favorites);

    // Copie identique (nouvelle référence, comme une réponse de l'API).
    store.dispatch(new SyncFavorites([{ ...p1 }]));

    expect(store.selectSnapshot(FavoritesState.favorites)).toBe(before);
  });

  it('ne mute jamais le tableau précédent', () => {
    const store = createStore();
    store.dispatch(new AddFavorite(p1));
    const before = store.selectSnapshot(FavoritesState.favorites);

    store.dispatch(new AddFavorite(p2));
    store.dispatch(new UpdateFavorite({ ...p1, title: 'Modifié' }));
    store.dispatch(new RemoveFavorite('1'));

    expect(before).toEqual([p1]);
    expect(p1.title).toBe('Pollution 1');
    expect(store.selectSnapshot(FavoritesState.favorites)).not.toBe(before);
  });

  it('survit à un rechargement grâce au localStorage', () => {
    createStore().dispatch([new AddFavorite(p1), new AddFavorite(p2)]);
    expect(JSON.parse(localStorage.getItem('favorites')!).items).toHaveLength(2);

    const reloaded = createStore();
    expect(ids(reloaded)).toEqual(['1', '2']);

    reloaded.dispatch(new UpdateFavorite({ ...p1, title: 'Modifié' }));
    const afterUpdate = createStore();
    expect(afterUpdate.selectSnapshot(FavoritesState.favorites)[0].title).toBe('Modifié');

    afterUpdate.dispatch(new ClearFavorites());
    expect(createStore().selectSnapshot(FavoritesState.countFavorites)).toBe(0);
  });
});
