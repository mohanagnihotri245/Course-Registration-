import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { CourseApiService } from '../../core/course-api.service';
import { Course } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { CoursesPage } from './courses-page';

const course = (id: string, extra: Partial<Course> = {}): Course => ({
  id, code: id.toUpperCase(), title: `Course ${id}`, description: '', instructor: '',
  capacity: 10, seatsTaken: 4, status: 'OPEN', ...extra,
});

describe('CoursesPage', () => {
  const api = { listCourses: vi.fn(), listRegistrations: vi.fn(), register: vi.fn() };

  beforeEach(() => {
    api.listCourses.mockReset().mockReturnValue(of([course('a')]));
    api.listRegistrations.mockReset().mockReturnValue(of([]));
    api.register.mockReset().mockReturnValue(of({ courseId: 'a', registeredAt: '' }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CourseApiService, useValue: api },
        { provide: AuthService, useValue: { isSignedIn: signal(true) } },
      ],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(CoursesPage);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element, buttons: () => element.querySelectorAll('button') };
  }

  it('registers and updates the course without reloading', async () => {
    const { fixture, element, buttons } = await render();
    expect(element.textContent).toContain('6 of 10 seats left');
    buttons()[0].click();
    await fixture.whenStable();
    expect(element.textContent).toContain('5 of 10 seats left');
    expect(element.textContent).toContain('Registered');
    expect(TestBed.inject(NotificationService).current()?.kind).toBe('success');
  });

  it('offers no button for full, closed or already registered courses', async () => {
    api.listCourses.mockReturnValue(
      of([course('a'), course('b', { seatsTaken: 10 }), course('c', { status: 'CLOSED' })]),
    );
    api.listRegistrations.mockReturnValue(of([{ registeredAt: '', course: course('a') }]));
    expect((await render()).buttons()).toHaveLength(0);
  });

  it('shows why registering failed and refreshes the list', async () => {
    const body = { error: { code: 'COURSE_FULL', message: 'This course is full.' } };
    api.register.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: body })),
    );
    const { buttons } = await render();
    buttons()[0].click();
    expect(TestBed.inject(NotificationService).current()?.text).toBe('This course is full.');
    expect(api.listCourses).toHaveBeenCalledTimes(2);
  });

  it('shows an error with a retry button when loading fails', async () => {
    api.listCourses.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );
    const { element, buttons } = await render();
    expect(element.textContent).toContain('could not reach the server');
    expect(buttons()[0].textContent).toContain('Try again');
  });
});
