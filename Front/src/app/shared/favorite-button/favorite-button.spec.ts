import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Store, provideStore } from '@ngxs/store';

import { Pollution } from '../../models/pollution';
import { Toaster } from '../../services/toaster';
import { FavoritesState } from '../states/favorites/favorites.state';
import { FavoriteButton } from './favorite-button';

describe('FavoriteButton', () => {
  const pollution: Pollution = {
    id: 'p-1',
    title: 'Bidons',
    type: 'Chimique',
    description: 'Description',
    observedAt: '2026-09-12',
    place: 'Paris',
    latitude: null,
    longitude: null,
    photoUrl: '',
    dangerIndex: 120,
  };

  let fixture: ComponentFixture<FavoriteButton>;
  let store: Store;
  let button: () => HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FavoriteButton],
      providers: [provideStore([FavoritesState])],
    }).compileComponents();

    store = TestBed.inject(Store);
    fixture = TestBed.createComponent(FavoriteButton);
    fixture.componentRef.setInput('pollution', pollution);
    fixture.detectChanges();
    button = () => fixture.nativeElement.querySelector('button');
  });

  it('ajoute puis retire la pollution des favoris, en mettant à jour son icône', () => {
    const show = vi.spyOn(TestBed.inject(Toaster), 'show');
    expect(button().classList).not.toContain('active');
    expect(button().getAttribute('aria-label')).toBe('Ajouter aux favoris : Bidons');

    button().click();
    fixture.detectChanges();

    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(1);
    expect(button().classList).toContain('active');
    expect(button().getAttribute('aria-label')).toBe('Retirer des favoris : Bidons');
    expect(show).toHaveBeenLastCalledWith('« Bidons » a été ajoutée à vos favoris.', 'success');

    button().click();
    fixture.detectChanges();

    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(0);
    expect(button().classList).not.toContain('active');
    expect(show).toHaveBeenLastCalledWith('« Bidons » a été retirée de vos favoris.', 'info');
  });

  it('affiche un libellé visible en mode « withLabel »', () => {
    fixture.componentRef.setInput('withLabel', true);
    fixture.detectChanges();

    expect(button().textContent!.trim()).toBe('Ajouter aux favoris');
    expect(button().hasAttribute('aria-label')).toBe(false);
  });
});
