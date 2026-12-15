import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Store, provideStore } from '@ngxs/store';

import { environment } from '../../../environments/environment';
import { AuthSession, User } from '../../models/user';
import { AuthState } from '../../store/auth/auth.state';
import { Login } from './login';

describe('Login', () => {
  const url = `${environment.apiBaseUrl}/auth/login`;

  const user: User = {
    id: 'u-1',
    login: 'mdupont',
    lastName: 'Dupont',
    firstName: 'Marie',
    email: 'marie@exemple.fr',
    createdAt: '2026-10-15T10:00:00.000Z',
  };
  const session: AuthSession = {
    accessToken: 'jwt-de-test',
    refreshToken: 'refresh-de-test',
    user,
  };

  let fixture: ComponentFixture<Login>;
  let el: HTMLElement;
  let http: HttpTestingController;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  const submitButton = () => el.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  async function fill(id: string, value: string): Promise<void> {
    const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function render(returnUrl?: string): Promise<void> {
    fixture = TestBed.createComponent(Login);
    fixture.componentRef.setInput('returnUrl', returnUrl);
    el = fixture.nativeElement;
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function submit(email = 'marie@exemple.fr', password = 'Secret123'): Promise<void> {
    await fill('email', email);
    await fill('password', password);
    submitButton().click();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideStore([AuthState]),
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => http.verify());

  it('refuse un email mal formé', async () => {
    await render();
    await submit('pas-un-email', 'Secret123');

    expect(el.textContent).toContain('Un email valide est requis.');
    http.expectNone(url);
  });

  it('signale les champs requis au lieu de soumettre un formulaire vide', async () => {
    await render();
    submitButton().click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Un email valide est requis.');
    expect(el.textContent).toContain('Le mot de passe est requis.');
    http.expectNone(url);
  });

  it("connecte l'utilisateur puis l'emmène sur la page demandée", async () => {
    await render('/pollutions/nouvelle');
    await submit();

    expect(submitButton().disabled).toBe(true);

    const request = http.expectOne(url);
    expect(request.request.body).toEqual({ email: 'marie@exemple.fr', password: 'Secret123' });
    request.flush(session);

    // Le compte et le JWT renvoyés par l'API ont été confiés au store via l'action Login.
    const store = TestBed.inject(Store);
    expect(store.selectSnapshot(AuthState.user)).toMatchObject({
      email: 'marie@exemple.fr',
      nom: 'Marie Dupont',
    });
    expect(store.selectSnapshot(AuthState.accessToken)).toBe('jwt-de-test');
    expect(navigateByUrl).toHaveBeenCalledWith('/pollutions/nouvelle');
  });

  it("revient à la liste quand aucune page n'est demandée", async () => {
    await render();
    await submit();

    http.expectOne(url).flush(session);

    expect(navigateByUrl).toHaveBeenCalledWith('/pollutions');
  });

  it('affiche le refus du serveur et réactive le bouton', async () => {
    await render();
    await submit('marie@exemple.fr', 'faux');

    http
      .expectOne(url)
      .flush(
        { message: 'Email ou mot de passe incorrect.' },
        { status: 401, statusText: 'Unauthorized' },
      );
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')!.textContent).toContain('incorrect');
    expect(submitButton().disabled).toBe(false);
    expect(TestBed.inject(Store).selectSnapshot(AuthState.isAuthenticated)).toBe(false);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });
});
