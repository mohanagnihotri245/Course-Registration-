import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import {
  AuthorizationType,
  LambdaIntegration,
  type MethodOptions,
  ResponseType,
  RestApi,
  TokenAuthorizer,
} from 'aws-cdk-lib/aws-apigateway';
import { AttributeType, BillingMode, Table } from 'aws-cdk-lib/aws-dynamodb';
import { Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import type { Construct } from 'constructs';
import { join } from 'node:path';
import { COURSES_INDEX } from '../src/repositories/keys';

export class CourseRegistrationStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);
    const allowedOrigin = process.env.ALLOWED_ORIGIN ?? 'http://localhost:4200';

    const table = new Table(this, 'Table', {
      partitionKey: { name: 'PK', type: AttributeType.STRING },
      sortKey: { name: 'SK', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      // Fine for a demo. A real system would keep the table when the stack is deleted.
      removalPolicy: RemovalPolicy.DESTROY,
    });
    table.addGlobalSecondaryIndex({
      indexName: COURSES_INDEX,
      partitionKey: { name: 'GSI1PK', type: AttributeType.STRING },
      sortKey: { name: 'GSI1SK', type: AttributeType.STRING },
    });

    const jwtSecret = new Secret(this, 'JwtSecret', {
      generateSecretString: { passwordLength: 64, excludePunctuation: true },
    });

    const lambda = (name: string) =>
      new NodejsFunction(this, name, {
        entry: join(import.meta.dirname, `../src/handlers/${name}.ts`),
        runtime: Runtime.NODEJS_22_X,
        memorySize: 512, // More memory also means more CPU, which password hashing needs.
        timeout: Duration.seconds(10),
        environment: {
          TABLE_NAME: table.tableName,
          JWT_SECRET_ARN: jwtSecret.secretArn,
          ALLOWED_ORIGIN: allowedOrigin,
        },
      });

    const signUp = lambda('sign-up');
    const signIn = lambda('sign-in');
    const listCourses = lambda('list-courses');
    const listRegistrations = lambda('list-registrations');
    const register = lambda('register');
    const unregister = lambda('unregister');
    const authorizerFn = lambda('authorizer');

    // Each function gets only the access it needs.
    table.grantReadWriteData(signUp);
    table.grantReadData(signIn);
    table.grantReadData(listCourses);
    table.grantReadData(listRegistrations);
    table.grantReadWriteData(register);
    table.grantReadWriteData(unregister);
    for (const fn of [signUp, signIn, authorizerFn]) jwtSecret.grantRead(fn);

    const api = new RestApi(this, 'Api', {
      restApiName: 'course-registration',
      defaultCorsPreflightOptions: {
        allowOrigins: [allowedOrigin],
        allowHeaders: ['Content-Type', 'Authorization'],
        allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      },
      deployOptions: { throttlingRateLimit: 50, throttlingBurstLimit: 100 },
    });

    // Errors made by API Gateway itself skip our handlers, so give them CORS headers and our shape.
    const errorResponse = (name: string, type: ResponseType, code: string, message: string) =>
      api.addGatewayResponse(name, {
        type,
        responseHeaders: { 'Access-Control-Allow-Origin': `'${allowedOrigin}'` },
        templates: { 'application/json': JSON.stringify({ error: { code, message } }) },
      });
    errorResponse('Unauthorized', ResponseType.UNAUTHORIZED, 'UNAUTHORIZED', 'Please sign in to continue.');
    errorResponse('Default4xx', ResponseType.DEFAULT_4XX, 'BAD_REQUEST', 'The request was rejected.');
    errorResponse('Default5xx', ResponseType.DEFAULT_5XX, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');

    const signedIn: MethodOptions = {
      authorizationType: AuthorizationType.CUSTOM,
      authorizer: new TokenAuthorizer(this, 'Authorizer', {
        handler: authorizerFn,
        // The returned policy covers one method only, so it must not be reused for others.
        resultsCacheTtl: Duration.seconds(0),
      }),
    };

    const auth = api.root.addResource('auth');
    auth.addResource('signup').addMethod('POST', new LambdaIntegration(signUp));
    auth.addResource('signin').addMethod('POST', new LambdaIntegration(signIn));
    api.root.addResource('courses').addMethod('GET', new LambdaIntegration(listCourses));
    const registrations = api.root.addResource('me').addResource('registrations');
    registrations.addMethod('GET', new LambdaIntegration(listRegistrations), signedIn);
    registrations.addMethod('POST', new LambdaIntegration(register), signedIn);
    registrations
      .addResource('{courseId}')
      .addMethod('DELETE', new LambdaIntegration(unregister), signedIn);

    new CfnOutput(this, 'TableName', { value: table.tableName });
  }
}
