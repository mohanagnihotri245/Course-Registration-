import { describe, expect, it, vi } from 'vitest';
import type { RegisterOutcome } from '../../src/repositories/registration-repository';
import { CourseService } from '../../src/services/course-service';
import type { Course } from '../../src/shared/types';

const course = (id: string): Course => ({
  id, code: id, title: id, description: '', instructor: '', capacity: 10, seatsTaken: 1, status: 'OPEN',
});

function setup() {
  const courses = { list: vi.fn(), findByIds: vi.fn() };
  const registrations = { listByStudent: vi.fn(), register: vi.fn(), unregister: vi.fn() };
  return { courses, registrations, service: new CourseService(courses, registrations) };
}

describe('CourseService', () => {
  it('registers a student', async () => {
    const { registrations, service } = setup();
    registrations.register.mockResolvedValue('REGISTERED');
    const result = await service.register('s1', 'cs101');
    expect(result).toEqual({ courseId: 'cs101', registeredAt: expect.any(String) });
    expect(registrations.register).toHaveBeenCalledWith('s1', 'cs101', result.registeredAt);
  });

  it.each<[RegisterOutcome, number]>([
    ['ALREADY_REGISTERED', 409],
    ['COURSE_FULL', 409],
    ['COURSE_CLOSED', 409],
    ['COURSE_NOT_FOUND', 404],
  ])('turns %s into a %i error', async (outcome, status) => {
    const { registrations, service } = setup();
    registrations.register.mockResolvedValue(outcome);
    await expect(service.register('s1', 'cs101')).rejects.toMatchObject({ status, code: outcome });
  });

  it('rejects unregistering from a course the student is not in', async () => {
    const { registrations, service } = setup();
    registrations.unregister.mockResolvedValue(false);
    await expect(service.unregister('s1', 'cs101')).rejects.toMatchObject({
      status: 404,
      code: 'NOT_REGISTERED',
    });
  });

  it('lists registrations newest first with course details', async () => {
    const { courses, registrations, service } = setup();
    registrations.listByStudent.mockResolvedValue([
      { courseId: 'a', registeredAt: '2026-01-01T00:00:00.000Z' },
      { courseId: 'b', registeredAt: '2026-02-01T00:00:00.000Z' },
    ]);
    courses.findByIds.mockResolvedValue([course('a'), course('b')]);
    const result = await service.listRegistrations('s1');
    expect(result.map((r) => r.course.id)).toEqual(['b', 'a']);
  });
});
