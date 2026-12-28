import { courseService } from '../container';
import { getStudentId, httpHandler, parseJson, respond } from '../shared/http';
import { courseIdSchema, validate } from '../shared/validation';

export const handler = httpHandler(async (event) => {
  const studentId = getStudentId(event);
  const { courseId } = validate(courseIdSchema, parseJson(event));
  return respond(201, await courseService.register(studentId, courseId));
});
