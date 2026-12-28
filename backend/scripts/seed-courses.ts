import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { type DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { COURSES_PARTITION, keys } from '../src/repositories/keys';
import type { Course } from '../src/shared/types';

const course = (
  id: string,
  code: string,
  title: string,
  instructor: string,
  description: string,
  capacity: number,
  extra: Partial<Course> = {},
): Course => ({
  id, code, title, instructor, description, capacity, seatsTaken: 0, status: 'OPEN', ...extra,
});

export const sampleCourses: Course[] = [
  course('cs101', 'CS101', 'Introduction to Programming', 'Dr. Meera Nair', 'Variables, functions and problem solving in Python.', 40),
  course('cs210', 'CS210', 'Data Structures', 'Prof. Daniel Osei', 'Lists, trees, hash tables and when to use each.', 30),
  course('cs305', 'CS305', 'Cloud Architecture', 'Dr. Lena Fischer', 'Designing reliable systems from managed services.', 25),
  course('ma120', 'MA120', 'Linear Algebra', 'Prof. Tomas Silva', 'Vectors, matrices and linear transformations.', 35),
  course('ds200', 'DS200', 'Applied Statistics', 'Dr. Hana Sato', 'Sampling, estimation and testing with real data.', 1),
  // One full and one closed course, so both "unavailable" cases can be shown.
  course('de150', 'DE150', 'Interface Design', 'Amira Haddad', 'Layout, typography and usability testing.', 20, { seatsTaken: 20 }),
  course('hi110', 'HI110', 'History of Computing', 'Prof. Owen Clarke', 'From mechanical calculators to the modern web.', 50, { status: 'CLOSED' }),
];

/** Safe to run again: existing courses keep their seat counts. */
export async function seedCourses(db: DynamoDBDocumentClient, table: string): Promise<void> {
  for (const item of sampleCourses) {
    try {
      await db.send(
        new PutCommand({
          TableName: table,
          Item: { ...keys.course(item.id), GSI1PK: COURSES_PARTITION, GSI1SK: item.title, ...item },
          ConditionExpression: 'attribute_not_exists(PK)',
        }),
      );
    } catch (error) {
      if (!(error instanceof ConditionalCheckFailedException)) throw error;
    }
  }
}
