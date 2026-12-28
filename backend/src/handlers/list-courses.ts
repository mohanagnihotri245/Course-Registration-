import { courseService } from '../container';
import { httpHandler, respond } from '../shared/http';

export const handler = httpHandler(async () =>
  respond(200, { courses: await courseService.listCourses() }),
);
