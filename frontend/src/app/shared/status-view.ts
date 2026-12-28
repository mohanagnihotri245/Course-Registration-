import { Component, input, output } from '@angular/core';

/** The loading, empty and error states used by every list page. */
@Component({
  selector: 'app-status-view',
  template: `
    @switch (kind()) {
      @case ('loading') {
        <p class="status" role="status">{{ message() }}</p>
      }
      @case ('empty') {
        <div class="status">
          <p>{{ message() }}</p>
          <ng-content />
        </div>
      }
      @case ('error') {
        <div class="status" role="alert">
          <p>{{ message() }}</p>
          <button type="button" class="button secondary" (click)="retry.emit()">Try again</button>
        </div>
      }
    }
  `,
  styles: `
    .status { padding: 3rem 1.5rem; text-align: center; color: var(--muted); border: 1px dashed var(--line); border-radius: var(--radius); }
    p { margin: 0; }
    div p { margin-bottom: 1rem; }
  `,
})
export class StatusView {
  readonly kind = input.required<'loading' | 'empty' | 'error'>();
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
