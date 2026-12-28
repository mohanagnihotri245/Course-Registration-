import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from './models';

function readBody(error: unknown): ApiErrorBody['error'] | undefined {
  return error instanceof HttpErrorResponse
    ? (error.error as Partial<ApiErrorBody> | null)?.error
    : undefined;
}

/** Turns any failed request into a sentence we can show. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 0) {
    return 'We could not reach the server. Check your connection and try again.';
  }
  return readBody(error)?.message ?? 'Something went wrong. Please try again.';
}

/** Messages for single form fields, by field name. */
export function fieldErrors(error: unknown): Record<string, string> {
  return readBody(error)?.details ?? {};
}
