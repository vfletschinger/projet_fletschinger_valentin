import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Toaster } from '../../services/toaster';

/**
 * Pile de notifications en bas de l'écran, alimentée par le service `Toaster`.
 * La zone `aria-live` existe en permanence : les lecteurs d'écran annoncent chaque message ajouté.
 */
@Component({
  selector: 'app-toast-stack',
  standalone: true,
  template: `
    <div class="stack" role="status" aria-live="polite">
      @for (toast of toaster.toasts(); track toast.id) {
        <p class="toast" [class.success]="toast.tone === 'success'">
          <span class="dot" aria-hidden="true"></span>
          <span class="message">{{ toast.message }}</span>
          <button
            type="button"
            class="close"
            aria-label="Fermer la notification"
            (click)="toaster.dismiss(toast.id)"
          >
            ×
          </button>
        </p>
      }
    </div>
  `,
  styleUrl: './toast-stack.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastStack {
  protected readonly toaster = inject(Toaster);
}
