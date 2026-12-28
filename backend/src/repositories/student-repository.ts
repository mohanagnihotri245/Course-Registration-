import { TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import {
  type DynamoDBDocumentClient,
  GetCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import type { StudentCredentials } from '../shared/types';
import { keys } from './keys';

export class StudentRepository {
  constructor(
    private readonly db: DynamoDBDocumentClient,
    private readonly table: string,
  ) {}

  /** Returns false if the email is already used. */
  async create(student: StudentCredentials): Promise<boolean> {
    const { id, name, email, passwordHash } = student;
    try {
      await this.db.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              // DynamoDB only guarantees unique keys, so the email gets an item of its own.
              Put: {
                TableName: this.table,
                Item: { ...keys.email(email), id, name, email, passwordHash },
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
            { Put: { TableName: this.table, Item: { ...keys.student(id), id, name, email } } },
          ],
        }),
      );
      return true;
    } catch (error) {
      if (
        error instanceof TransactionCanceledException &&
        error.CancellationReasons?.[0]?.Code === 'ConditionalCheckFailed'
      ) {
        return false;
      }
      throw error;
    }
  }

  async findByEmail(email: string): Promise<StudentCredentials | undefined> {
    const { Item } = await this.db.send(
      new GetCommand({ TableName: this.table, Key: keys.email(email), ConsistentRead: true }),
    );
    if (!Item) return undefined;
    return { id: Item.id, name: Item.name, email: Item.email, passwordHash: Item.passwordHash };
  }
}
