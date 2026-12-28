// Local defaults only. Import this file before anything else.
process.env.TABLE_NAME ??= 'course-registration';
process.env.DYNAMODB_ENDPOINT ??= 'http://localhost:8000';
process.env.JWT_SECRET ??= 'local-development-only-secret-do-not-deploy';
process.env.ALLOWED_ORIGIN ??= 'http://localhost:4200';
// DynamoDB Local accepts any region and credentials, but the SDK insists on having some.
process.env.AWS_REGION ??= 'us-east-1';
process.env.AWS_ACCESS_KEY_ID ??= 'local';
process.env.AWS_SECRET_ACCESS_KEY ??= 'local';
