import { TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import {
  type DynamoDBDocumentClient,
  paginateQuery,
  TransactWriteCommand,
  type TransactWriteCommandInput,
} from '@aws-sdk/lib-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';
import type { Registration } from '../shared/types';
import { keys, REGISTRATION_PREFIX } from './keys';

export type RegisterOutcome =
  | 'REGISTERED'
  | 'ALREADY_REGISTERED'
  | 'COURSE_NOT_FOUND'
  | 'COURSE_CLOSED'
  | 'COURSE_FULL';

const MAX_ATTEMPTS = 6;

export class RegistrationRepository {
  constructor(
    private readonly db: DynamoDBDocumentClient,
    private readonly table: string,
  ) {}

  async listByStudent(studentId: string): Promise<Registration[]> {
    const registrations: Registration[] = [];
    const pages = paginateQuery(
      { client: this.db },
      {
        TableName: this.table,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': keys.student(studentId).PK,
          ':prefix': REGISTRATION_PREFIX,
        },
        ConsistentRead: true,
      },
    );
    for await (const page of pages) {
      for (const item of page.Items ?? []) {
        registrations.push({ courseId: item.courseId, registeredAt: item.registeredAt });
      }
    }
    return registrations;
  }

  /**
   * Creates the registration and takes a seat, or does neither.
   * The checks run inside DynamoDB, so two students cannot both get the last seat.
   */
  async register(
    studentId: string,
    courseId: string,
    registeredAt: string,
  ): Promise<RegisterOutcome> {
    const failure = await this.transact([
      {
        Put: {
          TableName: this.table,
          Item: { ...keys.registration(studentId, courseId), courseId, registeredAt },
          ConditionExpression: 'attribute_not_exists(PK)',
        },
      },
      {
        Update: {
          TableName: this.table,
          Key: keys.course(courseId),
          UpdateExpression: 'SET seatsTaken = seatsTaken + :one',
          ConditionExpression: '#status = :open AND seatsTaken < #capacity',
          ExpressionAttributeNames: { '#status': 'status', '#capacity': 'capacity' },
          ExpressionAttributeValues: { ':one': 1, ':open': 'OPEN' },
          // On failure, send back the course so we can tell the student why.
          ReturnValuesOnConditionCheckFailure: 'ALL_OLD',
        },
      },
    ]);

    if (!failure) return 'REGISTERED';

    // Reasons are in the same order as the items above.
    const [registration, course] = failure.CancellationReasons ?? [];
    if (registration?.Code === 'ConditionalCheckFailed') return 'ALREADY_REGISTERED';
    if (course?.Code === 'ConditionalCheckFailed') {
      if (!course.Item) return 'COURSE_NOT_FOUND';
      return unmarshall(course.Item).status === 'OPEN' ? 'COURSE_FULL' : 'COURSE_CLOSED';
    }
    throw failure;
  }

  /** Deletes the registration and frees the seat. Returns false if there was no registration. */
  async unregister(studentId: string, courseId: string): Promise<boolean> {
    const failure = await this.transact([
      {
        Delete: {
          TableName: this.table,
          Key: keys.registration(studentId, courseId),
          ConditionExpression: 'attribute_exists(PK)',
        },
      },
      {
        Update: {
          TableName: this.table,
          Key: keys.course(courseId),
          UpdateExpression: 'SET seatsTaken = seatsTaken - :one',
          ConditionExpression: 'attribute_exists(PK)',
          ExpressionAttributeValues: { ':one': 1 },
        },
      },
    ]);

    if (!failure) return true;
    if (failure.CancellationReasons?.[0]?.Code === 'ConditionalCheckFailed') return false;
    throw failure;
  }

  /**
   * Runs a transaction and returns the failure, if any. When two transactions touch the same
   * course at the same moment DynamoDB rejects one with TransactionConflict, so we try again.
   */
  private async transact(
    items: TransactWriteCommandInput['TransactItems'],
  ): Promise<TransactionCanceledException | undefined> {
    for (let attempt = 1; ; attempt++) {
      try {
        await this.db.send(new TransactWriteCommand({ TransactItems: items }));
        return undefined;
      } catch (error) {
        if (!(error instanceof TransactionCanceledException)) throw error;
        const conflict = error.CancellationReasons?.some((r) => r.Code === 'TransactionConflict');
        if (!conflict || attempt === MAX_ATTEMPTS) return error;
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 50 * 2 ** attempt));
      }
    }
  }
}
