import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { errorMessage, fieldErrors } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { NotificationService } from '../../core/notification.service';
import { FormField } from '../../shared/form-field';

@Component({
  selector: 'app-sign-up-page',
  imports: [ReactiveFormsModule, RouterLink, FormField],
  template: `
    <section class="narrow">
      <h1>Create an account</h1>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <app-form-field label="Name" fieldId="name" [control]="form.controls.name">
          <input id="name" type="text" autocomplete="name" formControlName="name" aria-describedby="name-error" />
        </app-form-field>
        <app-form-field label="Email" fieldId="email" [control]="form.controls.email">
          <input id="email" type="email" autocomplete="email" formControlName="email" aria-describedby="email-error" />
        </app-form-field>
        <app-form-field label="Password" fieldId="password" [control]="form.controls.password">
          <input id="password" type="password" autocomplete="new-password" formControlName="password" aria-describedby="password-error" placeholder="At least 8 characters" />
        </app-form-field>
        @if (error()) {
          <p class="form-error" role="alert">{{ error() }}</p>
        }
        <button class="button" [disabled]="submitting()">{{ submitting() ? 'Creating account…' : 'Create account' }}</button>
      </form>
      <p>Already have an account? <a routerLink="/sign-in" queryParamsHandling="preserve">Sign in</a></p>
    </section>
  `,
})
export class SignUpPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  /** Filled from the ?returnUrl= query parameter. */
  readonly returnUrl = input<string>();
  protected readonly submitting = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) return;

    this.submitting.set(true);
    this.error.set('');
    this.auth
      .signUp(this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: ({ student }) => {
          this.notifications.success(`Welcome, ${student.name}. Your account is ready.`);
          this.router.navigateByUrl(this.returnUrl() ?? '/courses');
        },
        error: (error: unknown) => {
          // The server has the final say, so show its message next to the field it is about.
          for (const [field, message] of Object.entries(fieldErrors(error))) {
            this.form.get(field)?.setErrors({ server: message });
          }
          this.error.set(errorMessage(error));
        },
      });
  }
}
