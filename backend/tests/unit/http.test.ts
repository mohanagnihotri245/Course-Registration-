import type { APIGatewayProxyEvent } from 'aws-lambda';
import { describe, expect, it, vi } from 'vitest';
import { errors } from '../../src/shared/errors';
import { getStudentId, httpHandler, parseJson, respond } from '../../src/shared/http';
import { signUpSchema, validate } from '../../src/shared/validation';

const event = (over: object = {}) =>
  ({ body: null, requestContext: {}, ...over }) as unknown as APIGatewayProxyEvent;

describe('httpHandler', () => {
  it('returns expected errors with their status and code', async () => {
    const result = await httpHandler(async () => { throw errors.courseFull(); })(event());
    expect(result.statusCode).toBe(409);
    expect(JSON.parse(result.body).error.code).toBe('COURSE_FULL');
  });

  it('hides the details of unexpected errors', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await httpHandler(async () => { throw new Error('secret detail'); })(event());
    expect(result.statusCode).toBe(500);
    expect(result.body).not.toContain('secret detail');
    log.mockRestore();
  });

  it('returns 400 for invalid JSON', async () => {
    const handler = httpHandler(async (e) => respond(200, parseJson(e)));
    expect((await handler(event({ body: '{oops' }))).statusCode).toBe(400);
  });

  it('returns 401 when the authorizer supplied no student', async () => {
    const handler = httpHandler(async (e) => respond(200, getStudentId(e)));
    expect((await handler(event())).statusCode).toBe(401);
  });
});

describe('sign-up validation', () => {
  it('gives one message per invalid field', () => {
    try {
      validate(signUpSchema, { name: ' ', email: 'nope', password: 'short' });
      expect.unreachable();
    } catch (error) {
      expect(error).toMatchObject({
        status: 400,
        details: { name: expect.any(String), email: expect.any(String), password: expect.any(String) },
      });
    }
  });

  it('uses readable messages for missing fields', () => {
    try {
      validate(signUpSchema, {});
      expect.unreachable();
    } catch (error) {
      expect(error).toMatchObject({
        details: {
          name: 'Enter your name.',
          email: 'Enter your email.',
          password: 'Enter your password.',
        },
      });
    }
  });

  it('normalises the email', () => {
    const input = { name: 'Asha', email: ' Asha@Example.COM ', password: 'long-enough' };
    expect(validate(signUpSchema, input).email).toBe('asha@example.com');
  });
});
