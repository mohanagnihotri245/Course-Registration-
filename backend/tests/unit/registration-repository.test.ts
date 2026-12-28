import { DynamoDBClient, TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { mockClient } from 'aws-sdk-client-mock';
import { beforeEach, describe, expect, it } from 'vitest';
import { RegistrationRepository } from '../../src/repositories/registration-repository';

const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-1' }));
const db = mockClient(client);
const repository = new RegistrationRepository(client, 'table');

const cancelled = (...codes: string[]) =>
  new TransactionCanceledException({
    message: 'cancelled',
    $metadata: {},
    CancellationReasons: codes.map((Code) => ({ Code })),
  });

describe('RegistrationRepository', () => {
  beforeEach(() => db.reset());

  it('tries again when two students hit the same course at once', async () => {
    db.on(TransactWriteCommand)
      .rejectsOnce(cancelled('None', 'TransactionConflict'))
      .resolves({});
    expect(await repository.register('s1', 'cs101', 'now')).toBe('REGISTERED');
    expect(db.commandCalls(TransactWriteCommand)).toHaveLength(2);
  });

  it('reports a duplicate even when the course is also full', async () => {
    db.on(TransactWriteCommand).rejects(
      cancelled('ConditionalCheckFailed', 'ConditionalCheckFailed'),
    );
    expect(await repository.register('s1', 'cs101', 'now')).toBe('ALREADY_REGISTERED');
  });

  it('does not hide unexpected database errors', async () => {
    db.on(TransactWriteCommand).rejects(new Error('network down'));
    await expect(repository.register('s1', 'cs101', 'now')).rejects.toThrow('network down');
  });
});
