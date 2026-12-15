import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Store, provideStore } from '@ngxs/store';
import { App } from './app';
import { AuthSession } from './models/user';
import { Pollution } from './models/pollution';
import { AddFavorite } from './shared/states/favorites/favorites.actions';
import { FavoritesState } from './shared/states/favorites/favorites.state';
import { Login } from './store/auth/auth.actions';
import { AuthState } from './store/auth/auth.state';

describe('App', () => {
  const session: AuthSession = {
    user: {
      id: 'u-1',
      login: 'mdupont',
      lastName: 'Dupont',
      firstName: 'Marie',
      email: 'marie@exemple.fr',
      createdAt: '2026-10-15T10:00:00.000Z',
    },
    accessToken: 'jwt-de-test',
    refreshToken: 'refresh-de-test',
  };

  let fixture: ComponentFixture<App>;
  let el: HTMLElement;

  const hrefs = (selector: string) =>
    [...el.querySelectorAll(selector)].map((link) => link.getAttribute('href'));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideStore([AuthState, FavoritesState])],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('should create the app', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('propose la navigation vers les pollutions, les utilisateurs et les favoris', () => {
    expect(hrefs('.links a')).toEqual(['/pollutions', '/utilisateurs', '/favoris']);
  });

  it('affiche dans le badge le nombre de favoris, mis à jour en temps réel', () => {
    const badge = () => el.querySelector('.favorites-link .nav-badge')!.textContent!.trim();
    expect(badge()).toBe('0');

    TestBed.inject(Store).dispatch([
      new AddFavorite({ id: 'p-1', title: 'Bidons' } as Pollution),
      new AddFavorite({ id: 'p-2', title: 'Sacs' } as Pollution),
    ]);
    fixture.detectChanges();

    expect(badge()).toBe('2');
  });

  it('propose connexion et inscription à un visiteur', () => {
    expect(hrefs('.account a')).toEqual(['/login', '/inscription']);
    expect(el.querySelector('button.nav-link')).toBeNull();
  });

  it("salue l'utilisateur connecté et permet de se déconnecter", async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const store = TestBed.inject(Store);
    store.dispatch(new Login(session));
    fixture.detectChanges();

    expect(el.querySelector('.greeting')!.textContent).toContain('Bonjour, Marie Dupont');
    expect(hrefs('.account a')).toEqual([]);

    el.querySelector<HTMLButtonElement>('button.nav-link')!.click();
    fixture.detectChanges();

    expect(store.selectSnapshot(AuthState.isAuthenticated)).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
    expect(hrefs('.account a')).toEqual(['/login', '/inscription']);
  });
});
