import { Routes } from '@angular/router';
import { signedInGuard, signedOutGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'courses',
    title: 'Courses',
    loadComponent: () => import('./features/courses/courses-page').then((m) => m.CoursesPage),
  },
  {
    path: 'my-courses',
    title: 'My courses',
    canActivate: [signedInGuard],
    loadComponent: () =>
      import('./features/my-registrations/my-registrations-page').then(
        (m) => m.MyRegistrationsPage,
      ),
  },
  {
    path: 'sign-in',
    title: 'Sign in',
    canActivate: [signedOutGuard],
    loadComponent: () => import('./features/auth/sign-in-page').then((m) => m.SignInPage),
  },
  {
    path: 'sign-up',
    title: 'Create an account',
    canActivate: [signedOutGuard],
    loadComponent: () => import('./features/auth/sign-up-page').then((m) => m.SignUpPage),
  },
  { path: '**', redirectTo: 'courses' },
];
