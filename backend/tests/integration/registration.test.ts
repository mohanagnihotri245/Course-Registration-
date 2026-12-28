import '../../local/env';
import { randomUUID } from 'node:crypto';
import { DeleteTableCommand } from '@aws-sdk/client-dynamodb';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTable } from '../../scripts/create-table';
import { sampleCourses, seedCourses } from '../../scripts/seed-courses';
import { CourseRepository } from '../../src/repositories/course-repository';
import { RegistrationRepository } from '../../src/repositories/registration-repository';
import { StudentRepository } from '../../src/repositories/student-repository';
import { createDocumentClient } from '../../src/shared/dynamo';

// Runs the real queries and conditions against DynamoDB Local, in a table of its own.
const table = `test-${randomUUID()}`;
const db = createDocumentClient();
const courses = new CourseRepository(db, table);
const registrations = new RegistrationRepository(db, table);
const students = new StudentRepository(db, table);

const register = (studentId: string, courseId: string) =>
  registrations.register(studentId, courseId, new Date().toISOString());
const seatsTaken = async (id: string) => (await courses.findByIds([id]))[0]?.seatsTaken;

beforeAll(async () => {
  await createTable(db, table);
  await seedCourses(db, table);
});
afterAll(() => db.send(new DeleteTableCommand({ TableName: table })));

describe('with a real table', () => {
  it('lists every course sorted by title', async () => {
    const titles = (await courses.list()).map((c) => c.title);
    expect(titles).toHaveLength(sampleCourses.length);
    expect(titles).toEqual([...titles].sort());
  });

  it('registers once, refuses a duplicate, and frees the seat again', async () => {
    expect(await register('s1', 'cs101')).toBe('REGISTERED');
    expect(await register('s1', 'cs101')).toBe('ALREADY_REGISTERED');
    expect(await seatsTaken('cs101')).toBe(1);
    expect((await registrations.listByStudent('s1')).map((r) => r.courseId)).toEqual(['cs101']);

    expect(await registrations.unregister('s1', 'cs101')).toBe(true);
    expect(await registrations.unregister('s1', 'cs101')).toBe(false);
    expect(await seatsTaken('cs101')).toBe(0);
  });

  it('explains why a course is unavailable', async () => {
    expect(await register('s1', 'de150')).toBe('COURSE_FULL');
    expect(await register('s1', 'hi110')).toBe('COURSE_CLOSED');
    expect(await register('s1', 'nope')).toBe('COURSE_NOT_FOUND');
    expect(await registrations.listByStudent('s1')).toEqual([]);
  });

  it('gives the last seat to only one of several students', async () => {
    const outcomes = await Promise.all(
      Array.from({ length: 8 }, (_, i) => register(`racer-${i}`, 'ds200')),
    );
    expect(outcomes.filter((o) => o === 'REGISTERED')).toHaveLength(1);
    expect(outcomes.filter((o) => o === 'COURSE_FULL')).toHaveLength(7);
    expect(await seatsTaken('ds200')).toBe(1);
  });

  it('allows an email to be used once', async () => {
    const student = { name: 'Asha', email: 'asha@example.com', passwordHash: 'hash' };
    expect(await students.create({ ...student, id: 'a' })).toBe(true);
    expect(await students.create({ ...student, id: 'b' })).toBe(false);
    expect((await students.findByEmail(student.email))?.id).toBe('a');
  });
});
