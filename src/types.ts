export type UserRole = 'instructor' | 'student';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  type: 'video' | 'article';
  content: string; // Video URL or Article markdown text
  duration: string; // e.g., "12 mins"
  authorId: string;
  authorName: string;
  thumbnailUrl?: string;
  createdAt: string;
  courseName?: string; // Grouping category or course name
}

export interface CourseTrack {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  authorId?: string;
  authorName?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  courseName: string;
  duration?: string;
  passingScore?: number;
  questions: QuizQuestion[];
  createdAt: string;
  authorId?: string;
  authorName?: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
  thumbnailUrl?: string;
  duration: string;
}

export interface UserProgress {
  userId: string;
  lessonId: string;
  status: 'started' | 'completed';
  completedAt?: string;
  lastAccessedAt: string;
}

export interface PerformanceStats {
  totalStudents: number;
  totalLessons: number;
  totalCompletions: number;
  completionsByLesson: {
    lessonId: string;
    title: string;
    completions: number;
  }[];
  studentProgress: {
    studentId: string;
    studentName: string;
    studentEmail: string;
    startedCount: number;
    completedCount: number;
    completionPercentage: number;
  }[];
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface QuizSubmission {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  quizId: string;
  quizTitle: string;
  courseName: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  passingScore: number;
  passed: boolean;
  timeSpent?: string;
  answers?: { [questionId: string]: number };
  completedAt: string;
}

export interface QuizReportSummary {
  totalSubmissions: number;
  uniqueTestTakers: number;
  passedCount: number;
  failedCount: number;
  overallPassRate: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  submissions: QuizSubmission[];
}

export interface ExcelUserRow {
  fullName: string;
  accountRole: 'student' | 'instructor';
  emailAddress: string;
  securePassword: string;
  status?: 'valid' | 'invalid';
  validationError?: string;
}

export interface BulkUploadUserResponse {
  message: string;
  createdCount: number;
  failedCount: number;
  totalProcessed: number;
  createdUsers: User[];
  errors: {
    row: number;
    name?: string;
    email?: string;
    error: string;
  }[];
}


