/**
 * Stands in for API Gateway on a laptop: matches the route, runs the authorizer for protected
 * routes, then calls the same Lambda handlers that are deployed to AWS.
 */
import './env';
import { createServer } from 'node:http';
import type { APIGatewayProxyEvent } from 'aws-lambda';
import { handler as authorizer } from '../src/handlers/authorizer';
import { handler as listCourses } from '../src/handlers/list-courses';
import { handler as listRegistrations } from '../src/handlers/list-registrations';
import { handler as register } from '../src/handlers/register';
import { handler as signIn } from '../src/handlers/sign-in';
import { handler as signUp } from '../src/handlers/sign-up';
import { handler as unregister } from '../src/handlers/unregister';
import { type HttpHandler, respond } from '../src/shared/http';

interface Route {
  method: string;
  path: RegExp;
  handler: HttpHandler;
  isProtected?: boolean;
}

const routes: Route[] = [
  { method: 'POST', path: /^\/auth\/signup$/, handler: signUp },
  { method: 'POST', path: /^\/auth\/signin$/, handler: signIn },
  { method: 'GET', path: /^\/courses$/, handler: listCourses },
  { method: 'GET', path: /^\/me\/registrations$/, handler: listRegistrations, isProtected: true },
  { method: 'POST', path: /^\/me\/registrations$/, handler: register, isProtected: true },
  {
    method: 'DELETE',
    path: /^\/me\/registrations\/(?<courseId>[^/]+)$/,
    handler: unregister,
    isProtected: true,
  },
];

async function dispatch(method: string, path: string, authorization: string, body: string) {
  const route = routes.find((r) => r.method === method && r.path.test(path));
  if (!route) return respond(404, { error: { code: 'NOT_FOUND', message: 'Unknown route.' } });

  let context: unknown;
  if (route.isProtected) {
    try {
      const result = await authorizer({
        type: 'TOKEN',
        methodArn: 'local',
        authorizationToken: authorization,
      });
      context = result.context;
    } catch {
      return respond(401, {
        error: { code: 'UNAUTHORIZED', message: 'Please sign in to continue.' },
      });
    }
  }

  return route.handler({
    httpMethod: method,
    path,
    body,
    pathParameters: route.path.exec(path)?.groups ?? null,
    requestContext: { authorizer: context },
  } as unknown as APIGatewayProxyEvent);
}

const port = Number(process.env.PORT ?? 3000);

createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN,
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    });
    return res.end();
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  const result = await dispatch(
    req.method ?? 'GET',
    path,
    req.headers.authorization ?? '',
    Buffer.concat(chunks).toString(),
  );
  console.log(`${req.method} ${path} ${result.statusCode}`);
  res.writeHead(result.statusCode, result.headers as Record<string, string>);
  res.end(result.body);
}).listen(port, () => console.log(`API running at http://localhost:${port}`));
