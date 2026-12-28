import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { errorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { CourseApiService } from '../../core/course-api.service';
import { LoadState, toLoadState } from '../../core/load-state';
import { Course, RegisteredCourse } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { CourseCard } from '../../shared/course-card';
import { StatusView } from '../../shared/status-view';

@Component({
  selector: 'app-my-registrations-page',
  imports: [DatePipe, RouterLink, CourseCard, StatusView],
  template: `
    <h1>My courses</h1>
    @let view = state();
    @switch (view.status) {
      @case ('loading') {
        <app-status-view kind="loading" message="Loading your courses…" />
      }
      @case ('error') {
        <app-status-view kind="error" [message]="view.message" (retry)="load()" />
      }
      @case ('ready') {
        <div class="course-grid">
          @for (item of view.data; track item.course.id) {
            <app-course-card [course]="item.course">
              @if (confirmingId() === item.course.id) {
                <div class="actions">
                  <button type="button" class="button danger" [disabled]="pending()" (click)="unregister(item.course)">
                    {{ pending() ? 'Unregistering…' : 'Give up my seat' }}
                  </button>
                  <button type="button" class="button secondary" [disabled]="pending()" (click)="confirmingId.set(null)">
                    Keep it
                  </button>
                </div>
              } @else {
                <button
                  type="button"
                  class="button secondary"
                  [disabled]="pending()"
                  [attr.aria-label]="'Unregister from ' + item.course.title"
                  (click)="confirmingId.set(item.course.id)"
                >
                  Unregister
                </button>
              }
              <span class="date">Registered {{ item.registeredAt | date: 'd MMM y' }}</span>
            </app-course-card>
          } @empty {
            <app-status-view kind="empty" message="You are not registered for any courses.">
              <a routerLink="/courses">Browse courses</a>
            </app-status-view>
          }
        </div>
      }
    }
  `,
  styles: `
    .actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .date { width: 100%; color: var(--muted); font-size: 0.875rem; }
  `,
})
export class MyRegistrationsPage {
  private readonly api = inject(CourseApiService);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<LoadState<RegisteredCourse[]>>({ status: 'loading' });
  /** The course whose "Unregister" was pressed and now needs a second click. */
  protected readonly confirmingId = signal<string | null>(null);
  protected readonly pending = signal(false);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.api
      .listRegistrations()
      .pipe(toLoadState(), takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => this.state.set(state));
  }

  protected unregister(course: Course): void {
    this.pending.set(true);
    this.api
      .unregister(course.id)
      .pipe(
        finalize(() => {
          this.pending.set(false);
          this.confirmingId.set(null);
        }),
      )
      .subscribe({
        next: () => {
          this.notifications.success(`You are no longer registered for ${course.title}.`);
          this.state.update((state) =>
            state.status === 'ready'
              ? { ...state, data: state.data.filter((item) => item.course.id !== course.id) }
              : state,
          );
        },
        error: (error: unknown) => {
          if (!this.auth.isSignedIn()) return;
          this.notifications.error(errorMessage(error));
          this.load();
        },
      });
  }
}
