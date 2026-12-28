import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { errorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { FormField } from '../../shared/form-field';

@Component({
  selector: 'app-sign-in-page',
  imports: [ReactiveFormsModule, RouterLink, FormField],
  template: `
    <section class="narrow">
      <h1>Sign in</h1>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <app-form-field label="Email" fieldId="email" [control]="form.controls.email">
          <input id="email" type="email" autocomplete="email" formControlName="email" aria-describedby="email-error" />
        </app-form-field>
        <app-form-field label="Password" fieldId="password" [control]="form.controls.password">
          <input id="password" type="password" autocomplete="current-password" formControlName="password" aria-describedby="password-error" />
        </app-form-field>
        @if (error()) {
          <p class="form-error" role="alert">{{ error() }}</p>
        }
        <button class="button" [disabled]="submitting()">{{ submitting() ? 'Signing in…' : 'Sign in' }}</button>
      </form>
      <p>New here? <a routerLink="/sign-up" queryParamsHandling="preserve">Create an account</a></p>
    </section>
  `,
})
export class SignInPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Filled from the ?returnUrl= query parameter. */
  readonly returnUrl = input<string>();
  protected readonly submitting = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) return;

    this.submitting.set(true);
    this.error.set('');
    this.auth
      .signIn(this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => this.router.navigateByUrl(this.returnUrl() ?? '/courses'),
        error: (error: unknown) => this.error.set(errorMessage(error)),
      });
  }
}
