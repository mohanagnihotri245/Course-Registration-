import '../local/env';
import { createDocumentClient } from '../src/shared/dynamo';
import { createTable } from './create-table';
import { seedCourses } from './seed-courses';

const db = createDocumentClient();
const table = process.env.TABLE_NAME!;
await createTable(db, table);
await seedCourses(db, table);
console.log(`Table "${table}" is ready with sample courses.`);
