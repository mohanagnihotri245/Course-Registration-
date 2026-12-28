import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { AppError, errors } from './errors';

export type HttpHandler = (event: APIGatewayProxyEvent) => Promise<APIGatewayProxyResult>;

export function respond(statusCode: number, body?: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN ?? 'http://localhost:4200',
    },
    body: body === undefined ? '' : JSON.stringify(body),
  };
}

/** Wraps a handler so every error leaves the API in the same shape. */
export function httpHandler(fn: HttpHandler): HttpHandler {
  return async (event) => {
    try {
      return await fn(event);
    } catch (error) {
      if (error instanceof AppError) {
        const { code, message, details } = error;
        return respond(error.status, { error: { code, message, details } });
      }
      console.error('Unhandled error', error);
      return respond(500, {
        error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
      });
    }
  };
}

export function parseJson(event: APIGatewayProxyEvent): unknown {
  try {
    return JSON.parse(event.body ?? '');
  } catch {
    throw errors.invalidJson();
  }
}

/** The authorizer puts the ID here after checking the token, so clients cannot choose it. */
export function getStudentId(event: APIGatewayProxyEvent): string {
  const studentId: unknown = event.requestContext.authorizer?.studentId;
  if (typeof studentId !== 'string' || !studentId) throw errors.unauthorized();
  return studentId;
}
