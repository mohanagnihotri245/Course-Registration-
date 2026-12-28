import { BatchGetCommand, type DynamoDBDocumentClient, paginateQuery } from '@aws-sdk/lib-dynamodb';
import type { Course } from '../shared/types';
import { COURSES_INDEX, COURSES_PARTITION, keys } from './keys';

const BATCH_GET_LIMIT = 100;

/** Drops the table keys so they never reach the API response. */
export function toCourse(item: Record<string, any>): Course {
  const { id, code, title, description, instructor, capacity, seatsTaken, status } = item;
  return { id, code, title, description, instructor, capacity, seatsTaken, status };
}

export class CourseRepository {
  constructor(
    private readonly db: DynamoDBDocumentClient,
    private readonly table: string,
  ) {}

  /** All courses, sorted by title (the sort key of the index). */
  async list(): Promise<Course[]> {
    const courses: Course[] = [];
    const pages = paginateQuery(
      { client: this.db },
      {
        TableName: this.table,
        IndexName: COURSES_INDEX,
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': COURSES_PARTITION },
      },
    );
    for await (const page of pages) courses.push(...(page.Items ?? []).map(toCourse));
    return courses;
  }

  async findByIds(ids: string[]): Promise<Course[]> {
    const courses: Course[] = [];
    let pending: Record<string, any>[] = ids.map(keys.course);

    while (pending.length > 0) {
      const batch = pending.slice(0, BATCH_GET_LIMIT);
      const result = await this.db.send(
        new BatchGetCommand({
          RequestItems: { [this.table]: { Keys: batch, ConsistentRead: true } },
        }),
      );
      courses.push(...(result.Responses?.[this.table] ?? []).map(toCourse));
      // DynamoDB may return only part of a batch. Whatever is left goes back in the queue.
      const unprocessed = result.UnprocessedKeys?.[this.table]?.Keys ?? [];
      pending = [...pending.slice(BATCH_GET_LIMIT), ...unprocessed];
    }
    return courses;
  }
}
