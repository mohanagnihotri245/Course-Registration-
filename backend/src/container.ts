import { CourseRepository } from './repositories/course-repository';
import { RegistrationRepository } from './repositories/registration-repository';
import { StudentRepository } from './repositories/student-repository';
import { AuthService } from './services/auth-service';
import { CourseService } from './services/course-service';
import { loadJwtSecret, TokenService } from './services/token-service';
import { createDocumentClient } from './shared/dynamo';

/** Connects the layers. Runs once per Lambda container, so the database client is reused. */
const db = createDocumentClient();
const table = process.env.TABLE_NAME ?? 'course-registration';

export const tokenService = new TokenService(loadJwtSecret);
export const authService = new AuthService(new StudentRepository(db, table), tokenService);
export const courseService = new CourseService(
  new CourseRepository(db, table),
  new RegistrationRepository(db, table),
);
