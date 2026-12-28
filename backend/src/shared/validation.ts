import { z } from 'zod';
import { errors } from './errors';

const email = z.string('Enter your email.').trim().toLowerCase().pipe(z.email('Enter a valid email address.'));

export const signUpSchema = z.object({
  name: z.string('Enter your name.').trim().min(1, 'Enter your name.').max(100, 'Name is too long.'),
  email,
  password: z
    .string('Enter your password.')
    .min(8, 'Use at least 8 characters.')
    // bcrypt ignores everything after 72 bytes, so reject it instead of silently cutting it.
    .refine((p) => Buffer.byteLength(p) <= 72, 'Password is too long.'),
});

export const signInSchema = z.object({
  email,
  password: z.string('Enter your password.').min(1, 'Enter your password.'),
});

export const courseIdSchema = z.object({
  courseId: z.string('Enter a course ID.').regex(/^[\w-]{1,50}$/, 'Enter a valid course ID.'),
});

/** Returns the parsed value, or throws a 400 with one message per field. */
export function validate<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const details: Record<string, string> = {};
  for (const issue of result.error.issues) {
    details[issue.path.join('.') || 'body'] ??= issue.message;
  }
  throw errors.validation(details);
}
