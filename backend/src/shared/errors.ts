/** An expected failure that is safe to show to the client. Anything else becomes a 500. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, string>,
  ) {
    super(message);
  }
}

export const errors = {
  validation: (details: Record<string, string>) =>
    new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', details),
  invalidJson: () => new AppError(400, 'INVALID_JSON', 'The request body is not valid JSON.'),
  invalidCredentials: () => new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.'),
  unauthorized: () => new AppError(401, 'UNAUTHORIZED', 'Please sign in to continue.'),
  emailTaken: () => new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.'),
  courseNotFound: () => new AppError(404, 'COURSE_NOT_FOUND', 'This course does not exist.'),
  alreadyRegistered: () =>
    new AppError(409, 'ALREADY_REGISTERED', 'You are already registered for this course.'),
  courseFull: () => new AppError(409, 'COURSE_FULL', 'This course is full.'),
  courseClosed: () => new AppError(409, 'COURSE_CLOSED', 'This course is closed for registration.'),
  notRegistered: () =>
    new AppError(404, 'NOT_REGISTERED', 'You are not registered for this course.'),
};
