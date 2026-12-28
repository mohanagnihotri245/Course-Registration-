/** Every key in the single table is built here. The README explains the design. */
export const COURSES_INDEX = 'GSI1';
export const COURSES_PARTITION = 'COURSES';
export const REGISTRATION_PREFIX = 'COURSE#';

export const keys = {
  student: (studentId: string) => ({ PK: `STUDENT#${studentId}`, SK: 'PROFILE' }),
  email: (email: string) => ({ PK: `EMAIL#${email}`, SK: 'EMAIL' }),
  course: (courseId: string) => ({ PK: `COURSE#${courseId}`, SK: 'META' }),
  registration: (studentId: string, courseId: string) => ({
    PK: `STUDENT#${studentId}`,
    SK: `${REGISTRATION_PREFIX}${courseId}`,
  }),
};
