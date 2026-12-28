import { Component, computed, input } from '@angular/core';
import { Course } from '../core/models';

/** Shows one course. The page using it supplies the button or label for the bottom row. */
@Component({
  selector: 'app-course-card',
  template: `
    <article>
      <p class="code">{{ course().code }}</p>
      <h2>{{ course().title }}</h2>
      <p class="instructor">{{ course().instructor }}</p>
      <p class="description">{{ course().description }}</p>
      <footer>
        <span class="seats">{{ availability() }}</span>
        <ng-content />
      </footer>
    </article>
  `,
  styles: `
    :host { display: block; }
    article { display: flex; flex-direction: column; height: 100%; padding: 1.25rem; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
    p { margin: 0; }
    h2 { margin: 0.25rem 0 0; font-size: 1.125rem; line-height: 1.35; }
    .code { font-size: 0.875rem; font-weight: 600; color: var(--accent); }
    .instructor { color: var(--muted); font-size: 0.875rem; }
    .description { margin: 0.75rem 0 1.25rem; }
    footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-top: auto; min-height: 2.75rem; }
    .seats { color: var(--muted); font-size: 0.875rem; }
  `,
})
export class CourseCard {
  readonly course = input.required<Course>();

  protected readonly availability = computed(() => {
    const { status, capacity, seatsTaken } = this.course();
    if (status === 'CLOSED') return 'Registration closed';
    const left = capacity - seatsTaken;
    return left > 0 ? `${left} of ${capacity} seats left` : 'Full, no seats left';
  });
}
