# Student Course Registration

Students create an account, sign in, browse courses, and register or unregister.

- **Backend:** Node.js, TypeScript, API Gateway, Lambda, DynamoDB (AWS CDK for infrastructure)
- **Frontend:** Angular 21

## Run it locally

You need Node.js 20.19 or newer (22 recommended) and Docker. You do not need an AWS account.

```bash
# 1. Database, from the repository root
docker compose up -d

# 2. API, at http://localhost:3000
cd backend
npm ci
npm run setup:local   # creates the table and sample courses
npm run dev

# 3. Web app, at http://localhost:4200 (in a second terminal, from the repository root)
cd frontend
npm ci
npm start
```

DynamoDB Local runs in memory. After restarting the container, run `npm run setup:local` again and
create a new account. The sample data includes a course with one seat (Applied Statistics), a full
course (Interface Design) and a closed course (History of Computing).

`backend/local/server.ts` stands in for API Gateway. It matches the route, runs the authorizer, and
calls the same handlers that are deployed to Lambda.

## Run the tests

```bash
cd backend
npm test                   # unit tests, no Docker needed
npm run test:integration   # real queries against DynamoDB Local, needs Docker running
npm run typecheck

cd ../frontend
npm test -- --watch=false
```

## API

| Method and path | Sign-in needed | Success | Errors |
|---|---|---|---|
| `POST /auth/signup` `{name, email, password}` | No | 201 `{token, student}` | 400, 409 `EMAIL_TAKEN` |
| `POST /auth/signin` `{email, password}` | No | 200 `{token, student}` | 400, 401 `INVALID_CREDENTIALS` |
| `GET /courses` | No | 200 `{courses}` | |
| `GET /me/registrations` | Yes | 200 `{registrations}` | 401 |
| `POST /me/registrations` `{courseId}` | Yes | 201 `{courseId, registeredAt}` | 400, 401, 404 `COURSE_NOT_FOUND`, 409 `ALREADY_REGISTERED`, `COURSE_FULL` or `COURSE_CLOSED` |
| `DELETE /me/registrations/{courseId}` | Yes | 204 | 400, 401, 404 `NOT_REGISTERED` |

Protected routes expect `Authorization: Bearer <token>`. Every error has the same shape. `details`
appears only on validation errors.

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": { "email": "…" } } }
```

## Code structure

```
backend/
  src/handlers/       read the request, call a service, return a response
  src/services/       business rules
  src/repositories/   DynamoDB access only
  src/shared/         errors, validation, HTTP helpers, types
  src/container.ts    connects the layers
  infra/              CDK stack
  local/, scripts/    local server, table setup and sample courses
frontend/src/app/
  core/               auth and API services, interceptor, guards, models
  features/           sign in, sign up, courses, my courses
  shared/             course card, form field, status view, notification bar
```

## Authentication

1. Sign-up hashes the password with bcrypt. The password itself is never stored.
2. Sign-up and sign-in return a JWT that is signed with HS256 and expires after one hour. It holds
   only the student ID.
3. A Lambda authorizer checks the token before any protected handler runs, then passes the student
   ID on. Handlers never accept a student ID from the client, so nobody can act for someone else.
4. A wrong password and an unknown email give the same error, so sign-in does not reveal which
   emails have accounts.
5. In AWS the signing secret is generated and kept in Secrets Manager.

**Why not Cognito?** For a production system I would use Cognito, which adds email verification,
password reset and MFA. I used JWT here so the whole project runs without an AWS account.

**Token storage:** the web app keeps the token in `localStorage`. This is simple and survives a
refresh, but a cross-site scripting bug could read it. The short lifetime limits the damage. An
HttpOnly cookie would be safer, at the cost of CSRF protection and a shared domain.

## DynamoDB design

One table. The keys are chosen from the questions the app asks.

| Item | PK | SK | Other attributes |
|---|---|---|---|
| Student | `STUDENT#<id>` | `PROFILE` | name, email |
| Sign-in record | `EMAIL#<email>` | `EMAIL` | id, name, passwordHash |
| Course | `COURSE#<id>` | `META` | details, capacity, seatsTaken, status |
| Registration | `STUDENT#<id>` | `COURSE#<courseId>` | courseId, registeredAt |

| Question | How it is answered |
|---|---|
| Who is signing in? | Get `EMAIL#<email>` |
| Which courses is this student in? | Query `STUDENT#<id>` with SK starting `COURSE#`, then batch get the courses |
| Which courses exist? | Query index `GSI1`, where every course has `GSI1PK = COURSES` and is sorted by title |

**Unique emails.** DynamoDB only enforces uniqueness on keys, so the email is a key. Sign-up writes
both student items in one transaction and fails if the email item already exists.

**Registering** is one transaction with two conditions:

1. Create the registration, only if it does not exist. This stops duplicates.
2. Add one to `seatsTaken`, only if the course is open and `seatsTaken < capacity`.

Either both happen or neither does. Checking first and writing afterwards would let two students
take the last seat. If a condition fails, DynamoDB says which one, and that becomes the error the
student sees. An integration test has eight students compete for one seat.

**Unregistering** deletes the registration and frees the seat in one transaction.

**Limits.** All courses share one index partition, which suits a catalogue of hundreds or a few
thousand. A much larger one would need the key split, for example by department, and paging in the
API. The index also updates a moment after the table, so seat counts in the list can briefly be old.
The transaction checks the real count, so this can never overbook a course.

## Assumptions

- Courses are managed elsewhere. There are no admin screens, only sample data.
- Anyone can see the course list. Registering needs an account.
- "Unavailable" means full or closed.
- There are no timetable clashes, prerequisites, or limits on courses per student.
- Email verification and password reset are out of scope.

## Deploy to AWS

This needs AWS credentials and creates real resources.

```bash
cd backend
npm run synth                                 # optional: build the template only
npx cdk bootstrap                             # once per account and region
npm run deploy                                # prints the API URL and table name
TABLE_NAME=<table name> npm run seed:aws
```

Set the API URL, without its trailing slash, in `frontend/src/environments/environment.ts`. The web
app can be hosted anywhere static. Set `ALLOWED_ORIGIN` to its address when deploying so the browser
may call the API. To remove everything, run `npx cdk destroy`.
# Course-Registration-
