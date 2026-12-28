import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** A label, the input placed inside it, and the first error once the field has been touched. */
@Component({
  selector: 'app-form-field',
  template: `
    <label [for]="fieldId()">{{ label() }}</label>
    <ng-content />
    <p class="error" [id]="fieldId() + '-error'" aria-live="polite">{{ error() }}</p>
  `,
  styles: `
    :host { display: block; }
    label { display: block; margin-bottom: 0.375rem; font-weight: 600; }
    .error { min-height: 1.25rem; margin: 0.25rem 0 0.5rem; color: var(--danger); font-size: 0.875rem; line-height: 1.25rem; }
  `,
})
export class FormField {
  readonly label = input.required<string>();
  readonly fieldId = input.required<string>();
  readonly control = input.required<AbstractControl>();

  protected error(): string {
    const { errors, touched } = this.control();
    if (!errors || !touched) return '';
    if (errors['server']) return errors['server'];
    if (errors['required']) return `Enter your ${this.label().toLowerCase()}.`;
    if (errors['email']) return 'Enter a valid email address.';
    if (errors['minlength']) return `Use at least ${errors['minlength'].requiredLength} characters.`;
    return 'Check this field.';
  }
}
