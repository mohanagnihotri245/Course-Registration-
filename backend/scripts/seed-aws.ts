import { createDocumentClient } from '../src/shared/dynamo';
import { seedCourses } from './seed-courses';

const table = process.env.TABLE_NAME;
if (!table) throw new Error('Set TABLE_NAME to the table name printed by "npm run deploy".');
await seedCourses(createDocumentClient(), table);
console.log(`Sample courses added to "${table}".`);
