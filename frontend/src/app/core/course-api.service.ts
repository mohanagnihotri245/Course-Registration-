import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Course, RegisteredCourse, Registration } from './models';

@Injectable({ providedIn: 'root' })
export class CourseApiService {
  private readonly http = inject(HttpClient);
  private readonly registrationsUrl = `${environment.apiUrl}/me/registrations`;

  listCourses(): Observable<Course[]> {
    return this.http
      .get<{ courses: Course[] }>(`${environment.apiUrl}/courses`)
      .pipe(map((response) => response.courses));
  }

  listRegistrations(): Observable<RegisteredCourse[]> {
    return this.http
      .get<{ registrations: RegisteredCourse[] }>(this.registrationsUrl)
      .pipe(map((response) => response.registrations));
  }

  register(courseId: string): Observable<Registration> {
    return this.http.post<Registration>(this.registrationsUrl, { courseId });
  }

  unregister(courseId: string): Observable<void> {
    return this.http.delete<void>(`${this.registrationsUrl}/${encodeURIComponent(courseId)}`);
  }
}
