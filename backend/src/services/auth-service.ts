import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { StudentRepository } from '../repositories/student-repository';
import { errors } from '../shared/errors';
import type { Session, Student } from '../shared/types';
import type { TokenService } from './token-service';

const HASH_ROUNDS = 10;
// Compared against when the email is unknown, so both failures take about the same time.
const DUMMY_HASH = bcrypt.hashSync('no-such-student', HASH_ROUNDS);

export class AuthService {
  constructor(
    private readonly students: Pick<StudentRepository, 'create' | 'findByEmail'>,
    private readonly tokens: Pick<TokenService, 'issue'>,
  ) {}

  async signUp(input: { name: string; email: string; password: string }): Promise<Session> {
    const student: Student = { id: randomUUID(), name: input.name, email: input.email };
    const passwordHash = await bcrypt.hash(input.password, HASH_ROUNDS);

    const created = await this.students.create({ ...student, passwordHash });
    if (!created) throw errors.emailTaken();
    return this.startSession(student);
  }

  async signIn(input: { email: string; password: string }): Promise<Session> {
    const found = await this.students.findByEmail(input.email);
    const matches = await bcrypt.compare(input.password, found?.passwordHash ?? DUMMY_HASH);
    // Same error for both cases, so nobody can find out which emails have accounts.
    if (!found || !matches) throw errors.invalidCredentials();
    return this.startSession({ id: found.id, name: found.name, email: found.email });
  }

  private async startSession(student: Student): Promise<Session> {
    return { token: await this.tokens.issue(student.id), student };
  }
}
