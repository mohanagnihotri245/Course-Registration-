import type { CourseRepository } from '../repositories/course-repository';
import type { RegistrationRepository } from '../repositories/registration-repository';
import { errors } from '../shared/errors';
import type { Course, RegisteredCourse, Registration } from '../shared/types';

export class CourseService {
  constructor(
    private readonly courses: Pick<CourseRepository, 'list' | 'findByIds'>,
    private readonly registrations: Pick<
      RegistrationRepository,
      'listByStudent' | 'register' | 'unregister'
    >,
  ) {}

  listCourses(): Promise<Course[]> {
    return this.courses.list();
  }

  /** The student's courses, newest registration first. */
  async listRegistrations(studentId: string): Promise<RegisteredCourse[]> {
    const registrations = await this.registrations.listByStudent(studentId);
    const courses = await this.courses.findByIds(registrations.map((r) => r.courseId));
    const byId = new Map(courses.map((course) => [course.id, course]));

    return registrations
      .flatMap(({ courseId, registeredAt }) => {
        const course = byId.get(courseId);
        return course ? [{ registeredAt, course }] : [];
      })
      .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
  }

  async register(studentId: string, courseId: string): Promise<Registration> {
    const registeredAt = new Date().toISOString();
    const outcome = await this.registrations.register(studentId, courseId, registeredAt);

    switch (outcome) {
      case 'REGISTERED':
        return { courseId, registeredAt };
      case 'ALREADY_REGISTERED':
        throw errors.alreadyRegistered();
      case 'COURSE_NOT_FOUND':
        throw errors.courseNotFound();
      case 'COURSE_CLOSED':
        throw errors.courseClosed();
      case 'COURSE_FULL':
        throw errors.courseFull();
    }
  }

  async unregister(studentId: string, courseId: string): Promise<void> {
    const removed = await this.registrations.unregister(studentId, courseId);
    if (!removed) throw errors.notRegistered();
  }
}
