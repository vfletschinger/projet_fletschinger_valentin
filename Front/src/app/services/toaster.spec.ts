import { TestBed } from '@angular/core/testing';
import { Toaster } from './toaster';

describe('Toaster', () => {
  let toaster: Toaster;
  const messages = () => toaster.toasts().map(({ message }) => message);

  beforeEach(() => {
    vi.useFakeTimers();
    toaster = TestBed.inject(Toaster);
  });

  afterEach(() => vi.useRealTimers());

  it('affiche une notification puis la retire après le délai', () => {
    toaster.show('Ajoutée aux favoris', 'success', 3000);
    expect(toaster.toasts()).toEqual([
      { id: expect.any(Number), message: 'Ajoutée aux favoris', tone: 'success' },
    ]);

    vi.advanceTimersByTime(3000);
    expect(toaster.toasts()).toEqual([]);
  });

  it('ne garde que les trois notifications les plus récentes', () => {
    ['a', 'b', 'c', 'd'].forEach((message) => toaster.show(message));

    expect(messages()).toEqual(['b', 'c', 'd']);
  });

  it('permet de fermer une notification avant la fin du délai', () => {
    toaster.show('a');
    toaster.show('b');

    toaster.dismiss(toaster.toasts()[0].id);

    expect(messages()).toEqual(['b']);
  });
});
