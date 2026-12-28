import { courseService } from '../container';
import { getStudentId, httpHandler, respond } from '../shared/http';
import { courseIdSchema, validate } from '../shared/validation';

export const handler = httpHandler(async (event) => {
  const studentId = getStudentId(event);
  const { courseId } = validate(courseIdSchema, event.pathParameters);
  await courseService.unregister(studentId, courseId);
  return respond(204);
});
