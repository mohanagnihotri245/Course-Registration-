import { courseService } from '../container';
import { getStudentId, httpHandler, respond } from '../shared/http';

export const handler = httpHandler(async (event) => {
  const registrations = await courseService.listRegistrations(getStudentId(event));
  return respond(200, { registrations });
});
