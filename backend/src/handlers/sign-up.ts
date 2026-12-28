import { authService } from '../container';
import { httpHandler, parseJson, respond } from '../shared/http';
import { signUpSchema, validate } from '../shared/validation';

export const handler = httpHandler(async (event) => {
  const input = validate(signUpSchema, parseJson(event));
  return respond(201, await authService.signUp(input));
});
