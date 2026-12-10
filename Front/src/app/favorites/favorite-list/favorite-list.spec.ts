import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Store, provideStore } from '@ngxs/store';

import { of } from 'rxjs';

import { Pollution } from '../../models/pollution';
import { Confirmation } from '../../services/confirmation';
import { AddFavorite } from '../../shared/states/favorites/favorites.actions';
import { FavoritesState } from '../../shared/states/favorites/favorites.state';
import { FavoriteList } from './favorite-list';

describe('FavoriteList', () => {
  const pollution = (id: string, title: string): Pollution => ({
    id,
    title,
    type: 'Plastique',
    description: 'Description',
    observedAt: '2026-10-03',
    place: 'Marseille',
    latitude: null,
    longitude: null,
    photoUrl: '',
    dangerIndex: 35,
  });

  let fixture: ComponentFixture<FavoriteList>;
  let el: HTMLElement;
  let store: Store;

  const titles = () =>
    [...el.querySelectorAll('.item-title')].map((title) => title.textContent!.trim());
  const clearButton = () =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
      button.textContent!.includes('Vider tous mes favoris'),
    );

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FavoriteList],
      providers: [provideRouter([]), provideStore([FavoritesState])],
    }).compileComponents();

    store = TestBed.inject(Store);
    fixture = TestBed.createComponent(FavoriteList);
    el = fixture.nativeElement;
  });

  function withFavorites(): void {
    store.dispatch([
      new AddFavorite(pollution('p-1', 'Bidons')),
      new AddFavorite(pollution('p-2', 'Sacs')),
    ]);
    fixture.detectChanges();
  }

  it('affiche un message explicatif quand il n’y a aucun favori', () => {
    fixture.detectChanges();

    expect(el.textContent).toContain('Aucun favori enregistré');
    expect(clearButton()).toBeUndefined();
  });

  it('liste les pollutions en favori avec un lien vers leur détail', () => {
    withFavorites();

    expect(titles()).toEqual(['Bidons', 'Sacs']);
    expect(el.querySelector('.item-link')!.getAttribute('href')).toBe('/pollutions/p-1');
    expect(el.textContent).toContain('2 signalement(s) en favori');
  });

  it('retire un favori depuis son étoile', () => {
    withFavorites();

    el.querySelector<HTMLButtonElement>('.item .favorite')!.click();
    fixture.detectChanges();

    expect(titles()).toEqual(['Sacs']);
  });

  it('vide tous les favoris après confirmation', () => {
    withFavorites();
    vi.spyOn(TestBed.inject(Confirmation), 'ask').mockReturnValue(of(true));

    clearButton()!.click();
    fixture.detectChanges();

    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(0);
    expect(el.textContent).toContain('Aucun favori enregistré');
  });

  it("ne vide rien si l'utilisateur annule", () => {
    withFavorites();
    vi.spyOn(TestBed.inject(Confirmation), 'ask').mockReturnValue(of(false));

    clearButton()!.click();
    fixture.detectChanges();

    expect(titles()).toEqual(['Bidons', 'Sacs']);
  });
});
