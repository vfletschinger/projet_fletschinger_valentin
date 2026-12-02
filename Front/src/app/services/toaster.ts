import { Injectable, signal } from '@angular/core';

export type ToastTone = 'success' | 'info';

export interface Toast {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
}

/** Nombre de notifications visibles en même temps : les plus anciennes cèdent la place. */
const MAX_VISIBLE = 3;

/**
 * Notifications discrètes (« toasts »), affichées par `ToastStack` (placé une seule fois dans
 * `App`). Chaque notification disparaît d'elle-même après quelques secondes.
 */
@Injectable({ providedIn: 'root' })
export class Toaster {
  private nextId = 0;
  private readonly list = signal<readonly Toast[]>([]);

  /** Notifications affichées en ce moment, lues par `ToastStack`. */
  readonly toasts = this.list.asReadonly();

  show(message: string, tone: ToastTone = 'info', duration = 3000): void {
    const toast: Toast = { id: ++this.nextId, message, tone };
    this.list.update((toasts) => [...toasts.slice(-(MAX_VISIBLE - 1)), toast]);
    setTimeout(() => this.dismiss(toast.id), duration);
  }

  dismiss(id: number): void {
    this.list.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }
}
