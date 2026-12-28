import { authService } from '../container';
import { httpHandler, parseJson, respond } from '../shared/http';
import { signInSchema, validate } from '../shared/validation';

export const handler = httpHandler(async (event) => {
  const input = validate(signInSchema, parseJson(event));
  return respond(200, await authService.signIn(input));
});
