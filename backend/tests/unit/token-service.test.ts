import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { TokenService } from '../../src/services/token-service';

const tokens = new TokenService(async () => 'test-secret');

describe('TokenService', () => {
  it('accepts its own token', async () => {
    expect(await tokens.verify(await tokens.issue('s1'))).toBe('s1');
  });

  it.each([
    ['garbage', 'not-a-token'],
    ['signed with another secret', jwt.sign({}, 'other', { subject: 's1' })],
    ['expired', jwt.sign({}, 'test-secret', { subject: 's1', expiresIn: -1 })],
    ['unsigned', jwt.sign({}, '', { subject: 's1', algorithm: 'none' })],
  ])('rejects a token that is %s', async (_name, token) => {
    expect(await tokens.verify(token)).toBeUndefined();
  });
});
