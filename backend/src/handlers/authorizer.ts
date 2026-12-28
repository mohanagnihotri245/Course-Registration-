import type { APIGatewayAuthorizerResult, APIGatewayTokenAuthorizerEvent } from 'aws-lambda';
import { tokenService } from '../container';

/** Runs before every protected handler and passes the student ID on to it. */
export async function handler(
  event: APIGatewayTokenAuthorizerEvent,
): Promise<APIGatewayAuthorizerResult> {
  const token = /^Bearer (.+)$/i.exec(event.authorizationToken)?.[1];
  const studentId = token && (await tokenService.verify(token));
  // API Gateway turns this exact message into a 401 response.
  if (!studentId) throw new Error('Unauthorized');

  return {
    principalId: studentId,
    policyDocument: {
      Version: '2012-10-17',
      Statement: [{ Action: 'execute-api:Invoke', Effect: 'Allow', Resource: event.methodArn }],
    },
    context: { studentId },
  };
}
