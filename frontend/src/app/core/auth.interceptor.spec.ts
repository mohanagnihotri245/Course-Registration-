import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let server: HttpTestingController;
  let auth: AuthService;
  const session = { token: 'abc', student: { id: '1', name: 'Asha', email: 'asha@example.com' } };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'sign-in', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.signIn({ email: 'asha@example.com', password: 'password' }).subscribe();
    server.expectOne(`${environment.apiUrl}/auth/signin`).flush(session);
  });

  it('sends the token to the API only', () => {
    const http = TestBed.inject(HttpClient);
    http.get(`${environment.apiUrl}/me/registrations`).subscribe();
    http.get('https://other.example/data').subscribe();

    const api = server.expectOne(`${environment.apiUrl}/me/registrations`);
    const other = server.expectOne('https://other.example/data');
    expect(api.request.headers.get('Authorization')).toBe('Bearer abc');
    expect(other.request.headers.has('Authorization')).toBe(false);
  });

  it('signs the student out when the API answers 401', () => {
    TestBed.inject(HttpClient)
      .get(`${environment.apiUrl}/me/registrations`)
      .subscribe({ error: () => undefined });
    server
      .expectOne(`${environment.apiUrl}/me/registrations`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isSignedIn()).toBe(false);
  });
});
