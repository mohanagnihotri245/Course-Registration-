import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Session, SignInRequest, SignUpRequest } from './models';

const STORAGE_KEY = 'course-registration.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<Session | null>(readStoredSession());

  readonly student = computed(() => this.session()?.student ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly isSignedIn = computed(() => this.session() !== null);

  signUp(request: SignUpRequest): Observable<Session> {
    return this.http
      .post<Session>(`${environment.apiUrl}/auth/signup`, request)
      .pipe(tap((session) => this.save(session)));
  }

  signIn(request: SignInRequest): Observable<Session> {
    return this.http
      .post<Session>(`${environment.apiUrl}/auth/signin`, request)
      .pipe(tap((session) => this.save(session)));
  }

  signOut(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
  }

  private save(session: Session): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
  }
}

function readStoredSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}
