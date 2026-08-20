import { User, Lesson, UserProgress, PerformanceStats, AuthResponse, CourseTrack, Quiz, QuizSubmission, QuizReportSummary, BulkUploadUserResponse, ExcelUserRow } from '../types';

const API_BASE = '/api';

function getHeaders(): HeadersInit {
  const token = localStorage.getItem('apex_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

export const api = {
  // Authentication
  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Authentication failed');
    }
    const data = await res.json();
    localStorage.setItem('apex_token', data.token);
    localStorage.setItem('apex_user', JSON.stringify(data.user));
    return data;
  },

  logout() {
    localStorage.removeItem('apex_token');
    localStorage.removeItem('apex_user');
  },

  getCurrentUser(): User | null {
    const userStr = localStorage.getItem('apex_user');
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  // Course Tracks
  async getCourseTracks(): Promise<CourseTrack[]> {
    const res = await fetch(`${API_BASE}/course-tracks`, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to fetch course tracks');
    }
    return res.json();
  },

  async createCourseTrack(data: { name: string; description: string }): Promise<CourseTrack> {
    const res = await fetch(`${API_BASE}/course-tracks`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || 'Failed to create course track');
    }
    return res.json();
  },

  async updateCourseTrack(id: string, data: { name: string; description: string }): Promise<CourseTrack> {
    const res = await fetch(`${API_BASE}/course-tracks/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || 'Failed to update course track');
    }
    return res.json();
  },

  async deleteCourseTrack(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/course-tracks/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to delete course track');
    }
  },

  // User Management (Instructor Only)
  async createUser(userData: { email: string; name: string; role: 'instructor' | 'student'; password?: string }): Promise<{ message: string; user: User }> {
    const payload = {
      ...userData,
      password: userData.password || 'password123' // Default fallback password
    };
    const res = await fetch(`${API_BASE}/auth/create-user`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to create user');
    }
    return res.json();
  },

  async bulkUploadUsers(users: any[]): Promise<BulkUploadUserResponse> {
    const res = await fetch(`${API_BASE}/instructor/users/bulk-upload`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ users })
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to bulk upload users');
    }
    return res.json();
  },

  // Lessons
  async getLessons(searchQuery: string = '', typeFilter: string = ''): Promise<Lesson[]> {
    const params = new URLSearchParams();
    if (searchQuery) params.append('q', searchQuery);
    if (typeFilter) params.append('type', typeFilter);

    const url = `${API_BASE}/lessons?${params.toString()}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to fetch lessons');
    }
    return res.json();
  },

  async createLesson(lessonData: Omit<Lesson, 'id' | 'authorId' | 'authorName' | 'createdAt'>): Promise<Lesson> {
    const res = await fetch(`${API_BASE}/lessons`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(lessonData)
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to create lesson');
    }
    return res.json();
  },

  async updateLesson(lessonId: string, lessonData: Partial<Lesson>): Promise<Lesson> {
    const res = await fetch(`${API_BASE}/lessons/${lessonId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(lessonData)
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to update lesson');
    }
    return res.json();
  },

  async deleteLesson(lessonId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/lessons/${lessonId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to delete lesson');
    }
  },

  // Quizzes CRUD
  async getQuizzes(courseName?: string): Promise<Quiz[]> {
    const params = new URLSearchParams();
    if (courseName) params.append('courseName', courseName);
    const url = `${API_BASE}/quizzes${params.toString() ? `?${params.toString()}` : ''}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to fetch quizzes');
    }
    return res.json();
  },

  async getQuiz(id: string): Promise<Quiz> {
    const res = await fetch(`${API_BASE}/quizzes/${id}`, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to fetch quiz');
    }
    return res.json();
  },

  async createQuiz(quizData: Partial<Quiz>): Promise<Quiz> {
    const res = await fetch(`${API_BASE}/quizzes`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(quizData)
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to create quiz');
    }
    return res.json();
  },

  async updateQuiz(id: string, quizData: Partial<Quiz>): Promise<Quiz> {
    const res = await fetch(`${API_BASE}/quizzes/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(quizData)
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to update quiz');
    }
    return res.json();
  },

  async deleteQuiz(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/quizzes/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to delete quiz');
    }
  },

  // Progress Tracking
  async getProgress(): Promise<UserProgress[]> {
    const res = await fetch(`${API_BASE}/progress`, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to fetch progress logs');
    }
    return res.json();
  },

  async updateProgress(lessonId: string, status: 'started' | 'completed'): Promise<UserProgress> {
    const res = await fetch(`${API_BASE}/progress/${lessonId}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ status })
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to update progress status');
    }
    const data = await res.json();
    return data.progress;
  },

  // Analytics (Instructor Only)
  async getStats(): Promise<PerformanceStats> {
    const res = await fetch(`${API_BASE}/instructor/stats`, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to fetch performance stats');
    }
    return res.json();
  },

  // Test Takers & Quiz Assessment Reports (Instructor Only)
  async getQuizReports(params?: { courseName?: string; quizId?: string; status?: string; q?: string }): Promise<QuizReportSummary> {
    const searchParams = new URLSearchParams();
    if (params?.courseName) searchParams.append('courseName', params.courseName);
    if (params?.quizId) searchParams.append('quizId', params.quizId);
    if (params?.status) searchParams.append('status', params.status);
    if (params?.q) searchParams.append('q', params.q);

    const query = searchParams.toString();
    const url = `${API_BASE}/reports/quiz-submissions${query ? `?${query}` : ''}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to fetch test taker reports');
    }
    return res.json();
  },

  // Submit Test Attempt
  async submitQuizAttempt(data: {
    quizId?: string;
    quizTitle?: string;
    courseName?: string;
    score: number;
    totalQuestions: number;
    passingScore?: number;
    timeSpent?: string;
    answers?: Record<string, number>;
  }): Promise<QuizSubmission> {
    const res = await fetch(`${API_BASE}/quizzes/submit`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || 'Failed to submit quiz attempt');
    }
    return res.json();
  },

  // Delete Test Record (Instructor Only)
  async deleteQuizReport(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/reports/quiz-submissions/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to delete test taker record');
    }
  },

  // Notification Reminders
  async sendEmailNotification(email: string, subject: string, body: string): Promise<any> {
    const res = await fetch(`${API_BASE}/notifications/send-email`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, subject, body })
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to send notification email');
    }
    return res.json();
  },

  async updateProfile(userData: { name: string; email: string; role?: 'instructor' | 'student' }): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/update-profile`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(userData)
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to update profile');
    }
    const data = await res.json();
    localStorage.setItem('apex_token', data.token);
    localStorage.setItem('apex_user', JSON.stringify(data.user));
    return data.user;
  }
};
