/** These match the API responses documented in the README. */
export interface Course {
  id: string;
  code: string;
  title: string;
  description: string;
  instructor: string;
  capacity: number;
  seatsTaken: number;
  status: 'OPEN' | 'CLOSED';
}

export interface Registration {
  courseId: string;
  registeredAt: string;
}

export interface RegisteredCourse {
  registeredAt: string;
  course: Course;
}

export interface Student {
  id: string;
  name: string;
  email: string;
}

export interface Session {
  token: string;
  student: Student;
}

export interface SignInRequest {
  email: string;
  password: string;
}

export interface SignUpRequest extends SignInRequest {
  name: string;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: Record<string, string> };
}
