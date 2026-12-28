import { beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from '../../src/services/auth-service';
import { TokenService } from '../../src/services/token-service';
import type { StudentCredentials } from '../../src/shared/types';

const input = { name: 'Asha', email: 'asha@example.com', password: 'correct-horse' };

describe('AuthService', () => {
  let saved: Map<string, StudentCredentials>;
  let service: AuthService;
  const tokens = new TokenService(async () => 'test-secret');

  beforeEach(() => {
    saved = new Map();
    service = new AuthService(
      {
        create: async (student) => {
          if (saved.has(student.email)) return false;
          saved.set(student.email, student);
          return true;
        },
        findByEmail: async (email) => saved.get(email),
      },
      tokens,
    );
  });

  it('creates an account and signs the student in', async () => {
    const session = await service.signUp(input);
    expect(session.student).toEqual({ id: expect.any(String), name: 'Asha', email: input.email });
    expect(await tokens.verify(session.token)).toBe(session.student.id);
  });

  it('stores a hash, never the password', async () => {
    await service.signUp(input);
    expect(JSON.stringify([...saved.values()])).not.toContain(input.password);
  });

  it('rejects an email that is already used', async () => {
    await service.signUp(input);
    await expect(service.signUp(input)).rejects.toMatchObject({ status: 409, code: 'EMAIL_TAKEN' });
  });

  it('signs in with the right password and does not return the hash', async () => {
    const { student } = await service.signUp(input);
    const session = await service.signIn(input);
    expect(session.student).toEqual(student);
    expect(session.student).not.toHaveProperty('passwordHash');
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    await service.signUp(input);
    const expected = { status: 401, code: 'INVALID_CREDENTIALS' };
    await expect(service.signIn({ ...input, password: 'wrong' })).rejects.toMatchObject(expected);
    await expect(service.signIn({ ...input, email: 'x@example.com' })).rejects.toMatchObject(expected);
  });
});
