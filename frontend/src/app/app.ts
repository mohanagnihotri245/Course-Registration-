import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { NotificationBar } from './shared/notification-bar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NotificationBar],
  template: `
    <header>
      <div class="inner">
        <a class="brand" routerLink="/courses">Course Registration</a>
        <nav aria-label="Main">
          <a routerLink="/courses" routerLinkActive="active" ariaCurrentWhenActive="page">Courses</a>
          @if (auth.student(); as student) {
            <a routerLink="/my-courses" routerLinkActive="active" ariaCurrentWhenActive="page">My courses</a>
            <span class="student">{{ student.name }}</span>
            <button type="button" (click)="signOut()">Sign out</button>
          } @else {
            <a routerLink="/sign-in" routerLinkActive="active" ariaCurrentWhenActive="page">Sign in</a>
          }
        </nav>
      </div>
    </header>
    <main><router-outlet /></main>
    <app-notification-bar />
  `,
  styles: `
    header { background: var(--surface); border-bottom: 1px solid var(--line); }
    .inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 1.5rem; max-width: 68rem; margin: 0 auto; padding: 0.5rem 1rem; }
    .brand { padding: 0.5rem 0; font-size: 1.125rem; font-weight: 700; color: var(--text); text-decoration: none; }
    nav { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.25rem; }
    nav a, nav button { padding: 0.625rem 0; font: inherit; color: var(--text); text-decoration: none; background: none; border: 0; cursor: pointer; }
    nav a:hover, nav button:hover { text-decoration: underline; }
    nav a.active { font-weight: 600; color: var(--accent); }
    .student { max-width: 12rem; overflow: hidden; color: var(--muted); text-overflow: ellipsis; white-space: nowrap; }
    main { max-width: 68rem; margin: 0 auto; padding: 2rem 1rem 6rem; }
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected signOut(): void {
    this.auth.signOut();
    this.router.navigateByUrl('/sign-in');
  }
}
