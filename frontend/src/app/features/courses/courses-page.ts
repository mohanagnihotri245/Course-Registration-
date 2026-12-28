import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin, map, of } from 'rxjs';
import { errorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { CourseApiService } from '../../core/course-api.service';
import { LoadState, toLoadState } from '../../core/load-state';
import { Course } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { CourseCard } from '../../shared/course-card';
import { StatusView } from '../../shared/status-view';

interface CourseRow {
  course: Course;
  isRegistered: boolean;
}

@Component({
  selector: 'app-courses-page',
  imports: [RouterLink, CourseCard, StatusView],
  template: `
    <h1>Courses</h1>
    @let view = state();
    @switch (view.status) {
      @case ('loading') {
        <app-status-view kind="loading" message="Loading courses…" />
      }
      @case ('error') {
        <app-status-view kind="error" [message]="view.message" (retry)="load()" />
      }
      @case ('ready') {
        <div class="course-grid">
          @for (row of view.data; track row.course.id) {
            <app-course-card [course]="row.course">
              @if (row.isRegistered) {
                <a routerLink="/my-courses">Registered</a>
              } @else if (isAvailable(row.course)) {
                @if (auth.isSignedIn()) {
                  <button
                    type="button"
                    class="button"
                    [disabled]="pendingId() !== null"
                    [attr.aria-label]="'Register for ' + row.course.title"
                    (click)="register(row.course)"
                  >
                    {{ pendingId() === row.course.id ? 'Registering…' : 'Register' }}
                  </button>
                } @else {
                  <a routerLink="/sign-in">Sign in to register</a>
                }
              }
            </app-course-card>
          } @empty {
            <app-status-view kind="empty" message="No courses are listed yet." />
          }
        </div>
      }
    }
  `,
})
export class CoursesPage {
  private readonly api = inject(CourseApiService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly auth = inject(AuthService);
  protected readonly state = signal<LoadState<CourseRow[]>>({ status: 'loading' });
  protected readonly pendingId = signal<string | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    forkJoin({
      courses: this.api.listCourses(),
      registrations: this.auth.isSignedIn() ? this.api.listRegistrations() : of([]),
    })
      .pipe(
        map(({ courses, registrations }) => {
          const registeredIds = new Set(registrations.map((r) => r.course.id));
          return courses.map((course) => ({ course, isRegistered: registeredIds.has(course.id) }));
        }),
        toLoadState(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((state) => this.state.set(state));
  }

  protected isAvailable(course: Course): boolean {
    return course.status === 'OPEN' && course.seatsTaken < course.capacity;
  }

  protected register(course: Course): void {
    this.pendingId.set(course.id);
    this.api
      .register(course.id)
      .pipe(finalize(() => this.pendingId.set(null)))
      .subscribe({
        next: () => {
          this.notifications.success(`You are registered for ${course.title}.`);
          this.markRegistered(course.id);
        },
        error: (error: unknown) => {
          // A 401 is already handled by the interceptor.
          if (!this.auth.isSignedIn()) return;
          this.notifications.error(errorMessage(error));
          // The list was out of date (for example, the last seat just went), so refresh it.
          this.load();
        },
      });
  }

  private markRegistered(courseId: string): void {
    this.state.update((state) =>
      state.status !== 'ready'
        ? state
        : {
            status: 'ready',
            data: state.data.map((row) =>
              row.course.id === courseId
                ? {
                    course: { ...row.course, seatsTaken: row.course.seatsTaken + 1 },
                    isRegistered: true,
                  }
                : row,
            ),
          },
    );
  }
}
