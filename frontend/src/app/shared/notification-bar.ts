import { Component, inject } from '@angular/core';
import { NotificationService } from '../core/notification.service';

@Component({
  selector: 'app-notification-bar',
  template: `
    <div aria-live="polite">
      @if (notifications.current(); as notification) {
        <div class="bar" [class.error]="notification.kind === 'error'">
          <span>{{ notification.text }}</span>
          <button type="button" (click)="notifications.dismiss()">Dismiss</button>
        </div>
      }
    </div>
  `,
  styles: `
    .bar { position: fixed; z-index: 1; bottom: 1rem; left: 50%; transform: translateX(-50%); display: flex; align-items: center; justify-content: space-between; gap: 1rem; width: min(32rem, calc(100% - 2rem)); padding: 0.75rem 1rem; color: #fff; background: var(--success); border-radius: var(--radius); }
    .bar.error { background: var(--danger); }
    button { padding: 0.5rem; font: inherit; font-weight: 600; color: inherit; background: none; border: 0; cursor: pointer; }
    button:focus-visible { outline-color: #fff; }
  `,
})
export class NotificationBar {
  protected readonly notifications = inject(NotificationService);
}
