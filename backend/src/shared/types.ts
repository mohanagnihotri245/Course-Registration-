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

export interface Student {
  id: string;
  name: string;
  email: string;
}

/** Student plus the password hash. Never return this from the API. */
export interface StudentCredentials extends Student {
  passwordHash: string;
}

export interface Registration {
  courseId: string;
  registeredAt: string;
}

export interface RegisteredCourse {
  registeredAt: string;
  course: Course;
}

export interface Session {
  token: string;
  student: Student;
}
