import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import jwt from 'jsonwebtoken';

const EXPIRES_IN = '1h';
const ALGORITHM = 'HS256';

export class TokenService {
  constructor(private readonly getSecret: () => Promise<string>) {}

  async issue(studentId: string): Promise<string> {
    return jwt.sign({}, await this.getSecret(), {
      subject: studentId,
      expiresIn: EXPIRES_IN,
      algorithm: ALGORITHM,
    });
  }

  /** Returns the student ID, or undefined if the token is invalid or expired. */
  async verify(token: string): Promise<string | undefined> {
    const secret = await this.getSecret();
    try {
      // Fixing the algorithm stops a token from choosing a weaker one.
      const payload = jwt.verify(token, secret, { algorithms: [ALGORITHM] });
      return typeof payload === 'object' ? payload.sub : undefined;
    } catch {
      return undefined;
    }
  }
}

let cachedSecret: string | undefined;

/** JWT_SECRET is used locally. In AWS the secret comes from Secrets Manager, once per container. */
export async function loadJwtSecret(): Promise<string> {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!cachedSecret) {
    const result = await new SecretsManagerClient({}).send(
      new GetSecretValueCommand({ SecretId: process.env.JWT_SECRET_ARN }),
    );
    if (!result.SecretString) throw new Error('The JWT secret is empty');
    cachedSecret = result.SecretString;
  }
  return cachedSecret;
}
