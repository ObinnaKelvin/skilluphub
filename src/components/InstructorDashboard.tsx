import React, { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import { Lesson, PerformanceStats, CourseTrack, Quiz, QuizQuestion } from '../types';
import { 
  Users, 
  BookOpen, 
  CheckCircle, 
  UserPlus, 
  Video, 
  FileText, 
  AlertCircle,
  CheckCircle2,
  PlusCircle,
  BarChart3,
  ListTodo,
  Clock,
  Trash2,
  FolderPlus,
  Layers,
  ArrowRight,
  Edit2,
  Save,
  X,
  Search,
  RefreshCw,
  Eye,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ExternalLink,
  Filter,
  Check,
  Calendar,
  Play,
  HelpCircle,
  Award,
  Plus,
  Trash,
  ListOrdered,
  FileSpreadsheet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import TestReports from './TestReports';
import ExcelUserUpload from './ExcelUserUpload';

interface InstructorDashboardProps {
  lessons: Lesson[];
  onRefreshLessons: () => void;
  initialSubTab?: 'reports' | 'analytics' | 'create-track' | 'upload-lesson' | 'create-user';
}

export default function InstructorDashboard({ lessons, onRefreshLessons, initialSubTab }: InstructorDashboardProps) {
  // Tabs: 'reports' | 'analytics' | 'create-track' | 'upload-lesson' | 'create-user'
  const [subTab, setSubTab] = useState<'reports' | 'analytics' | 'create-track' | 'upload-lesson' | 'create-user'>(initialSubTab || 'upload-lesson');

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);
  const [stats, setStats] = useState<PerformanceStats | null>(null);
  const [courseTracks, setCourseTracks] = useState<CourseTrack[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Builder mode in left column: 'lesson' (video/article) | 'quiz' (assessment)
  const [builderMode, setBuilderMode] = useState<'lesson' | 'quiz'>('lesson');

  // Course Track creation form state
  const [trackName, setTrackName] = useState('');
  const [trackDesc, setTrackDesc] = useState('');
  const [isSubmittingTrack, setIsSubmittingTrack] = useState(false);
  const [trackSearchQuery, setTrackSearchQuery] = useState('');

  // Course Track editing state (Update functionality)
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editTrackName, setEditTrackName] = useState('');
  const [editTrackDesc, setEditTrackDesc] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // User creation form state
  const [userEnrollmentMode, setUserEnrollmentMode] = useState<'excel' | 'single'>('excel');
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState<'student' | 'instructor'>('student');
  const [userPassword, setUserPassword] = useState('');

  // Lesson creation & edit form state
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDesc, setLessonDesc] = useState('');
  const [lessonType, setLessonType] = useState<'video' | 'article'>('video');
  const [lessonDuration, setLessonDuration] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonThumbnail, setLessonThumbnail] = useState('');
  const [lessonCourseName, setLessonCourseName] = useState('');
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [isSubmittingLesson, setIsSubmittingLesson] = useState(false);

  // Quiz creation & edit form state
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDesc, setQuizDesc] = useState('');
  const [quizCourseName, setQuizCourseName] = useState('');
  const [quizDuration, setQuizDuration] = useState('15 mins');
  const [quizPassingScore, setQuizPassingScore] = useState<number>(70);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([
    {
      id: 'q-init-1',
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      explanation: ''
    }
  ]);
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);

  // Right column Syllabus filter & search state
  const [syllabusSearchQuery, setSyllabusSearchQuery] = useState('');
  const [syllabusTypeFilter, setSyllabusTypeFilter] = useState<'all' | 'video' | 'article' | 'quiz'>('all');
  const [collapsedTracks, setCollapsedTracks] = useState<Record<string, boolean>>({});

  // Preview Modal state
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);
  const [previewQuiz, setPreviewQuiz] = useState<Quiz | null>(null);

  const formRef = useRef<HTMLFormElement>(null);

  // Fetch performance data, course tracks, and quizzes
  const fetchStats = async () => {
    setLoading(true);
    try {
      const data = await api.getStats();
      setStats(data);
    } catch (err: any) {
      setError('Failed to fetch analytics statistics.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCourseTracks = async () => {
    try {
      const tracks = await api.getCourseTracks();
      setCourseTracks(tracks);
      // If lessonCourseName is empty and we have tracks, set default
      if (!lessonCourseName && tracks.length > 0) {
        setLessonCourseName(tracks[0].name);
      }
      if (!quizCourseName && tracks.length > 0) {
        setQuizCourseName(tracks[0].name);
      }
    } catch (err: any) {
      console.error('Failed to fetch course tracks:', err);
    }
  };

  const fetchQuizzes = async () => {
    try {
      const data = await api.getQuizzes();
      setQuizzes(data);
    } catch (err: any) {
      console.error('Failed to fetch quizzes:', err);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchCourseTracks();
    fetchQuizzes();
  }, [lessons]);

  const toggleTrackCollapse = (trackKey: string) => {
    setCollapsedTracks((prev) => ({
      ...prev,
      [trackKey]: !prev[trackKey]
    }));
  };

  const handleCreateCourseTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!trackName.trim() || !trackDesc.trim()) {
      setError('Both Course Track Name and Short Description are required.');
      return;
    }

    setIsSubmittingTrack(true);
    try {
      const newTrack = await api.createCourseTrack({
        name: trackName.trim(),
        description: trackDesc.trim()
      });

      setSuccess(`Course Track "${newTrack.name}" has been created successfully.`);
      setTrackName('');
      setTrackDesc('');
      setLessonCourseName(newTrack.name);
      await fetchCourseTracks();
    } catch (err: any) {
      setError(err.message || 'Failed to create course track.');
    } finally {
      setIsSubmittingTrack(false);
    }
  };

  const handleStartEditTrack = (track: CourseTrack) => {
    setError('');
    setSuccess('');
    setEditingTrackId(track.id);
    setEditTrackName(track.name);
    setEditTrackDesc(track.description);
  };

  const handleCancelEditTrack = () => {
    setEditingTrackId(null);
    setEditTrackName('');
    setEditTrackDesc('');
  };

  const handleSaveEditTrack = async (id: string) => {
    setError('');
    setSuccess('');

    if (!editTrackName.trim() || !editTrackDesc.trim()) {
      setError('Course Track Name and Short Description cannot be empty.');
      return;
    }

    setIsSavingEdit(true);
    try {
      const updated = await api.updateCourseTrack(id, {
        name: editTrackName.trim(),
        description: editTrackDesc.trim()
      });

      setSuccess(`Course Track "${updated.name}" updated successfully.`);
      setEditingTrackId(null);
      setEditTrackName('');
      setEditTrackDesc('');
      await fetchCourseTracks();
      onRefreshLessons();
    } catch (err: any) {
      setError(err.message || 'Failed to update course track.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteCourseTrack = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete the course track "${name}"? Any associated lessons will be kept.`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await api.deleteCourseTrack(id);
      setSuccess(`Course Track "${name}" has been deleted.`);
      if (editingTrackId === id) {
        handleCancelEditTrack();
      }
      await fetchCourseTracks();
    } catch (err: any) {
      setError(err.message || 'Failed to delete course track.');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!userEmail || !userName || !userPassword) {
      setError('Please fill in all user profile fields.');
      return;
    }

    try {
      await api.createUser({
        email: userEmail,
        name: userName,
        role: userRole,
        password: userPassword
      });
      setSuccess(`User Account for ${userName} (${userRole}) has been created successfully.`);
      // Reset fields
      setUserEmail('');
      setUserName('');
      setUserPassword('');
      setUserRole('student');
      fetchStats();
    } catch (err: any) {
      setError(err.message || 'Failed to register new account.');
    }
  };

  const handleStartEditLesson = (lesson: Lesson) => {
    setError('');
    setSuccess('');
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonDesc(lesson.description);
    setLessonType(lesson.type);
    setLessonDuration(lesson.duration);
    setLessonContent(lesson.content);
    setLessonThumbnail(lesson.thumbnailUrl || '');
    setLessonCourseName(lesson.courseName || 'General Studies');

    // Smooth scroll to form on mobile or small screens
    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCancelEditLesson = () => {
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonDesc('');
    setLessonType('video');
    setLessonDuration('');
    setLessonContent('');
    setLessonThumbnail('');
    if (courseTracks.length > 0) {
      setLessonCourseName(courseTracks[0].name);
    } else {
      setLessonCourseName('General Studies');
    }
  };

  const handleSaveOrPublishLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!lessonTitle.trim() || !lessonDesc.trim() || !lessonDuration.trim() || !lessonContent.trim()) {
      setError('Please fill in all required lesson parameters.');
      return;
    }

    setIsSubmittingLesson(true);

    try {
      if (editingLessonId) {
        // Update Lesson (CRUD: Update)
        const updated = await api.updateLesson(editingLessonId, {
          title: lessonTitle.trim(),
          description: lessonDesc.trim(),
          type: lessonType,
          duration: lessonDuration.trim(),
          content: lessonContent.trim(),
          thumbnailUrl: lessonThumbnail.trim() || undefined,
          courseName: lessonCourseName || 'General Studies'
        });

        setSuccess(`Lesson "${updated.title}" was updated successfully.`);
        handleCancelEditLesson();
      } else {
        // Create Lesson (CRUD: Create)
        const created = await api.createLesson({
          title: lessonTitle.trim(),
          description: lessonDesc.trim(),
          type: lessonType,
          duration: lessonDuration.trim(),
          content: lessonContent.trim(),
          thumbnailUrl: lessonThumbnail.trim() || undefined,
          courseName: lessonCourseName || 'General Studies'
        });

        setSuccess(`Lesson "${created.title}" has been published to course track "${lessonCourseName || 'General Studies'}".`);
        handleCancelEditLesson();
      }

      onRefreshLessons();
      await fetchCourseTracks();
    } catch (err: any) {
      setError(err.message || 'Failed to save lesson module.');
    } finally {
      setIsSubmittingLesson(false);
    }
  };

  const handleDeleteLesson = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"? This will permanently delete the module and associated student progress logs.`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await api.deleteLesson(id);
      setSuccess(`Module "${title}" deleted successfully.`);
      if (editingLessonId === id) {
        handleCancelEditLesson();
      }
      onRefreshLessons();
      fetchStats();
    } catch (err: any) {
      setError(err.message || 'Failed to delete lesson.');
    }
  };

  // --- Quiz CRUD Handlers ---
  const handleStartEditQuiz = (quiz: Quiz) => {
    setError('');
    setSuccess('');
    setBuilderMode('quiz');
    setEditingQuizId(quiz.id);
    setQuizTitle(quiz.title);
    setQuizDesc(quiz.description);
    setQuizCourseName(quiz.courseName || 'General Studies');
    setQuizDuration(quiz.duration || '15 mins');
    setQuizPassingScore(quiz.passingScore ?? 70);
    setQuizQuestions(
      quiz.questions && quiz.questions.length > 0
        ? quiz.questions.map((q) => ({
            id: q.id || `q-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            question: q.question,
            options: [...q.options],
            correctIndex: q.correctIndex,
            explanation: q.explanation || ''
          }))
        : [
            {
              id: 'q-init-1',
              question: '',
              options: ['', '', '', ''],
              correctIndex: 0,
              explanation: ''
            }
          ]
    );

    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCancelEditQuiz = () => {
    setEditingQuizId(null);
    setQuizTitle('');
    setQuizDesc('');
    setQuizDuration('15 mins');
    setQuizPassingScore(70);
    if (courseTracks.length > 0) {
      setQuizCourseName(courseTracks[0].name);
    } else {
      setQuizCourseName('General Studies');
    }
    setQuizQuestions([
      {
        id: 'q-init-1',
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        explanation: ''
      }
    ]);
  };

  const handleAddQuestion = () => {
    setQuizQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}-${prev.length + 1}`,
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        explanation: ''
      }
    ]);
  };

  const handleRemoveQuestion = (qIndex: number) => {
    if (quizQuestions.length <= 1) {
      setError('A quiz must have at least one question.');
      return;
    }
    setQuizQuestions((prev) => prev.filter((_, idx) => idx !== qIndex));
  };

  const handleQuestionTextChange = (qIndex: number, text: string) => {
    setQuizQuestions((prev) => {
      const next = [...prev];
      next[qIndex] = { ...next[qIndex], question: text };
      return next;
    });
  };

  const handleOptionTextChange = (qIndex: number, optIndex: number, text: string) => {
    setQuizQuestions((prev) => {
      const next = [...prev];
      const newOpts = [...next[qIndex].options];
      newOpts[optIndex] = text;
      next[qIndex] = { ...next[qIndex], options: newOpts };
      return next;
    });
  };

  const handleAddOption = (qIndex: number) => {
    setQuizQuestions((prev) => {
      const next = [...prev];
      if (next[qIndex].options.length >= 6) return prev;
      next[qIndex] = { ...next[qIndex], options: [...next[qIndex].options, ''] };
      return next;
    });
  };

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    setQuizQuestions((prev) => {
      const next = [...prev];
      if (next[qIndex].options.length <= 2) {
        setError('A question must contain at least 2 options.');
        return prev;
      }
      const newOpts = next[qIndex].options.filter((_, idx) => idx !== optIndex);
      let newCorrect = next[qIndex].correctIndex;
      if (newCorrect >= newOpts.length) {
        newCorrect = Math.max(0, newOpts.length - 1);
      }
      next[qIndex] = { ...next[qIndex], options: newOpts, correctIndex: newCorrect };
      return next;
    });
  };

  const handleSetCorrectOption = (qIndex: number, optIndex: number) => {
    setQuizQuestions((prev) => {
      const next = [...prev];
      next[qIndex] = { ...next[qIndex], correctIndex: optIndex };
      return next;
    });
  };

  const handleExplanationChange = (qIndex: number, text: string) => {
    setQuizQuestions((prev) => {
      const next = [...prev];
      next[qIndex] = { ...next[qIndex], explanation: text };
      return next;
    });
  };

  const handleSaveOrPublishQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!quizTitle.trim() || !quizDesc.trim()) {
      setError('Quiz Title and Short Description are required.');
      return;
    }

    if (quizQuestions.length === 0) {
      setError('At least one question is required for the quiz.');
      return;
    }

    // Validate questions and options
    for (let i = 0; i < quizQuestions.length; i++) {
      const q = quizQuestions[i];
      if (!q.question.trim()) {
        setError(`Question #${i + 1} requires a question prompt.`);
        return;
      }
      const validOpts = q.options.map((o) => o.trim()).filter(Boolean);
      if (validOpts.length < 2) {
        setError(`Question #${i + 1} requires at least 2 non-empty choice options.`);
        return;
      }
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        setError(`Question #${i + 1} has an invalid correct answer selection.`);
        return;
      }
      if (!q.options[q.correctIndex]?.trim()) {
        setError(`The marked correct answer in Question #${i + 1} cannot be empty.`);
        return;
      }
    }

    setIsSubmittingQuiz(true);

    try {
      const payload: Partial<Quiz> = {
        title: quizTitle.trim(),
        description: quizDesc.trim(),
        courseName: quizCourseName || 'General Studies',
        duration: quizDuration || '15 mins',
        passingScore: Number(quizPassingScore) || 70,
        questions: quizQuestions.map((q, idx) => ({
          id: q.id || `q-${Date.now()}-${idx + 1}`,
          question: q.question.trim(),
          options: q.options.map((opt) => opt.trim()),
          correctIndex: q.correctIndex,
          explanation: q.explanation?.trim() || ''
        }))
      };

      if (editingQuizId) {
        const updated = await api.updateQuiz(editingQuizId, payload);
        setSuccess(`Quiz Assessment "${updated.title}" updated successfully.`);
        handleCancelEditQuiz();
      } else {
        const created = await api.createQuiz(payload);
        setSuccess(`Quiz Assessment "${created.title}" published to "${created.courseName}".`);
        handleCancelEditQuiz();
      }

      await fetchQuizzes();
      await fetchCourseTracks();
    } catch (err: any) {
      setError(err.message || 'Failed to save quiz assessment.');
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  const handleDeleteQuiz = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete the quiz "${title}"?`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await api.deleteQuiz(id);
      setSuccess(`Quiz "${title}" was deleted successfully.`);
      if (editingQuizId === id) {
        handleCancelEditQuiz();
      }
      await fetchQuizzes();
    } catch (err: any) {
      setError(err.message || 'Failed to delete quiz.');
    }
  };

  return (
    <div className="space-y-6" id="instructor-dashboard-root">
      {/* Sub tabs header */}
      <div className="flex border-b border-zinc-800 bg-zinc-900/60 p-1.5 rounded-xl gap-1" id="instructor-sub-navigation">
        <button
          id="btn-subtab-reports"
          onClick={() => { setSubTab('reports'); setError(''); setSuccess(''); }}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            subTab === 'reports'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/15'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40'
          }`}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>Reports</span>
        </button>

        <button
          id="btn-subtab-analytics"
          onClick={() => { setSubTab('analytics'); setError(''); setSuccess(''); }}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            subTab === 'analytics'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/15'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>Performance Analytics</span>
        </button>

        <button
          id="btn-subtab-create-track"
          onClick={() => { setSubTab('create-track'); setError(''); setSuccess(''); }}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            subTab === 'create-track'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/15'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40'
          }`}
        >
          <FolderPlus className="h-3.5 w-3.5" />
          <span>Create Course Track</span>
        </button>

        <button
          id="btn-subtab-lesson"
          onClick={() => { setSubTab('upload-lesson'); setError(''); setSuccess(''); }}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            subTab === 'upload-lesson'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/15'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40'
          }`}
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Publish Lesson</span>
        </button>

        <button
          id="btn-subtab-user"
          onClick={() => { setSubTab('create-user'); setError(''); setSuccess(''); }}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            subTab === 'create-user'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/15'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Create Users</span>
        </button>
      </div>

      {/* Messaging alerts */}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2.5" id="instructor-error-banner">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs flex items-start gap-2.5" id="instructor-success-banner">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Subtab Contents: Reports */}
      {subTab === 'reports' && (
        <TestReports
          courseTracks={courseTracks}
          quizzes={quizzes}
        />
      )}

      {/* Subtab Contents: Analytics */}
      {subTab === 'analytics' && (
        <div className="space-y-6" id="analytics-tab-panel">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 text-zinc-500">
              <span className="h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-xs">Computing report metrics...</p>
            </div>
          ) : stats ? (
            <>
              {/* Aggregated Overview Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5" id="analytics-overview-grid">
                <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center gap-4">
                  <div className="h-11 w-11 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block">Total Enrolled Students</span>
                    <span className="text-2xl font-bold font-mono text-white leading-tight">{stats.totalStudents}</span>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center gap-4">
                  <div className="h-11 w-11 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block">Course Lessons Available</span>
                    <span className="text-2xl font-bold font-mono text-white leading-tight">{stats.totalLessons}</span>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center gap-4">
                  <div className="h-11 w-11 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block">Total Milestone Completions</span>
                    <span className="text-2xl font-bold font-mono text-white leading-tight">{stats.totalCompletions}</span>
                  </div>
                </div>
              </div>

              {/* Grid 2: Lesson Performance and Manage Lessons */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Lesson completions analytics with pure CSS bars */}
                <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4" id="lesson-bars-card">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-200">Module Popularity & Completions</h3>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Tracking completed logs across students</p>
                  </div>

                  <div className="space-y-3.5">
                    {stats.completionsByLesson.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-4 text-center">No lessons created yet.</p>
                    ) : (
                      stats.completionsByLesson.map((lesson) => {
                        const ratio = stats.totalStudents > 0 ? (lesson.completions / stats.totalStudents) * 100 : 0;
                        return (
                          <div key={lesson.lessonId} className="space-y-1.5" id={`lesson-completions-${lesson.lessonId}`}>
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-300 font-medium line-clamp-1">{lesson.title}</span>
                              <span className="text-zinc-400 font-mono text-[11px] shrink-0">
                                {lesson.completions} / {stats.totalStudents} Completed
                              </span>
                            </div>
                            <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-indigo-600 to-purple-500 rounded-full transition-all duration-300"
                                style={{ width: `${Math.max(ratio, 3)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Direct Course Management list */}
                <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4" id="manage-curriculum-card">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-200">Curriculum Content Manager</h3>
                      <p className="text-[10px] text-zinc-500 mt-0.5">Edit or remove modules from the program</p>
                    </div>
                    <span className="text-xs font-mono bg-zinc-950 px-2.5 py-0.5 rounded border border-zinc-800 text-zinc-400">
                      {lessons.length} Modules
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                    {lessons.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-6 text-center">Empty curriculum catalog.</p>
                    ) : (
                      lessons.map((lesson) => (
                        <div 
                          key={lesson.id} 
                          className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-950/80 border border-zinc-850 text-xs transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 pr-2">
                            {lesson.type === 'video' ? (
                              <Video className="h-4 w-4 text-red-400 shrink-0" />
                            ) : (
                              <FileText className="h-4 w-4 text-blue-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <span className="font-semibold text-zinc-200 line-clamp-1 block">{lesson.title}</span>
                              <span className="text-[10px] text-zinc-500 font-mono mt-0.5 block">{lesson.duration} • by {lesson.authorName}</span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDeleteLesson(lesson.id, lesson.title)}
                            className="p-1.5 rounded-md hover:bg-red-500/10 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                            title="Delete Lesson"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

              {/* Student Report Cards Table */}
              <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4" id="report-cards-table-container">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-200">Student Progress Matrix</h3>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Detailed records of user completion benchmarks</p>
                </div>

                <div className="overflow-x-auto border border-zinc-800 rounded-xl" id="analytics-table-wrapper">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-zinc-950 text-zinc-400 font-semibold border-b border-zinc-800">
                        <th className="p-4">Name</th>
                        <th className="p-4">Email</th>
                        <th className="p-4 text-center">Started</th>
                        <th className="p-4 text-center">Completed</th>
                        <th className="p-4">Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800 bg-zinc-900/40">
                      {stats.studentProgress.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-zinc-500">
                            No students enrolled yet. Use the "Create Users" tab to register students.
                          </td>
                        </tr>
                      ) : (
                        stats.studentProgress.map((student) => (
                          <tr key={student.studentId} className="hover:bg-zinc-900 transition-colors" id={`student-row-${student.studentId}`}>
                            <td className="p-4 font-semibold text-zinc-200">{student.studentName}</td>
                            <td className="p-4 text-zinc-400 font-mono">{student.studentEmail}</td>
                            <td className="p-4 text-center text-zinc-300 font-mono">{student.startedCount}</td>
                            <td className="p-4 text-center text-indigo-400 font-semibold font-mono">{student.completedCount}</td>
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <span className="font-semibold text-zinc-200 font-mono w-8 shrink-0">{student.completionPercentage}%</span>
                                <div className="w-24 h-1.5 bg-zinc-950 rounded-full overflow-hidden shrink-0">
                                  <div 
                                    className="h-full bg-indigo-600 rounded-full"
                                    style={{ width: `${student.completionPercentage}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Subtab Contents: Create Course Track */}
      {subTab === 'create-track' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
          id="course-track-management-panel"
        >
          {/* Creation Form */}
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                <FolderPlus className="h-4 w-4 text-indigo-400" />
                <span>Create Course Track</span>
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Establish high-level learning curriculum tracks, certificates, and thematic lesson groups
              </p>
            </div>

            <form onSubmit={handleCreateCourseTrack} className="space-y-4 max-w-2xl" id="create-course-track-form">
              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="course-track-name">
                  Course Track Name
                </label>
                <input
                  id="course-track-name"
                  type="text"
                  required
                  placeholder="e.g. Cloud Infrastructure & DevOps, Communication Ethics"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-600 transition-colors font-semibold"
                  value={trackName}
                  onChange={(e) => setTrackName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="course-track-description">
                  Short Description
                </label>
                <textarea
                  id="course-track-description"
                  required
                  rows={3}
                  placeholder="Provide a high-level syllabus summary, learning outcomes, and foundational topics covered in this track..."
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs text-zinc-200 placeholder-zinc-600 transition-colors leading-relaxed"
                  value={trackDesc}
                  onChange={(e) => setTrackDesc(e.target.value)}
                />
                <span className="text-[10px] text-zinc-500 block mt-1">
                  This description will appear on student course cards, syllabi, and milestone completion certificates.
                </span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  id="course-track-submit"
                  type="submit"
                  disabled={isSubmittingTrack}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-lg shadow-indigo-600/15"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>{isSubmittingTrack ? 'Creating Track...' : 'Create Course Track'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Existing Course Tracks Catalog & CRUD Operations */}
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5" id="course-tracks-catalog-section">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-indigo-400" />
                  <span>List of Course Tracks ({courseTracks.length})</span>
                </h4>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  View, manage, edit, and delete academic course tracks registered in the database
                </p>
              </div>

              {/* Search & Refresh Toolbar */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Filter tracks..."
                    value={trackSearchQuery}
                    onChange={(e) => setTrackSearchQuery(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 w-44 sm:w-56 transition-colors"
                  />
                  {trackSearchQuery && (
                    <button
                      onClick={() => setTrackSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  title="Refresh Course Tracks"
                  onClick={fetchCourseTracks}
                  className="p-2 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Track Items List */}
            {(() => {
              const filteredTracks = courseTracks.filter((t) => {
                if (!trackSearchQuery.trim()) return true;
                const q = trackSearchQuery.toLowerCase();
                return t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
              });

              if (filteredTracks.length === 0) {
                return (
                  <div className="py-12 text-center rounded-xl bg-zinc-950/40 border border-zinc-800/50">
                    <Layers className="h-8 w-8 text-zinc-600 mx-auto mb-2 opacity-60" />
                    <p className="text-xs font-semibold text-zinc-300">
                      {trackSearchQuery ? 'No matching course tracks found' : 'No course tracks created yet'}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-1 max-w-sm mx-auto">
                      {trackSearchQuery 
                        ? `No track names or descriptions match "${trackSearchQuery}". Try clearing the search query.`
                        : 'Use the form above to create your first curriculum course track.'}
                    </p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1" id="course-tracks-grid">
                  {filteredTracks.map((track) => {
                    const trackLessons = lessons.filter(
                      (l) => (l.courseName || 'General Studies').toLowerCase() === track.name.toLowerCase()
                    );
                    const isEditing = editingTrackId === track.id;

                    if (isEditing) {
                      return (
                        <div
                          key={track.id}
                          className="p-5 rounded-xl bg-zinc-950 border border-indigo-500/50 shadow-lg shadow-indigo-500/5 space-y-4"
                          id={`edit-track-card-${track.id}`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
                              <Edit2 className="h-3.5 w-3.5" />
                              <span>Edit Course Track</span>
                            </span>
                            <button
                              type="button"
                              onClick={handleCancelEditTrack}
                              className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <label className="block text-[10px] uppercase font-bold text-zinc-400 tracking-wider mb-1">
                                Course Track Name
                              </label>
                              <input
                                type="text"
                                value={editTrackName}
                                onChange={(e) => setEditTrackName(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-700 focus:border-indigo-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-zinc-100 font-semibold"
                                placeholder="Course Track Name"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] uppercase font-bold text-zinc-400 tracking-wider mb-1">
                                Short Description
                              </label>
                              <textarea
                                rows={3}
                                value={editTrackDesc}
                                onChange={(e) => setEditTrackDesc(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-700 focus:border-indigo-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-zinc-200 leading-relaxed"
                                placeholder="Track Description"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
                            <button
                              type="button"
                              onClick={handleCancelEditTrack}
                              disabled={isSavingEdit}
                              className="px-3 py-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditTrack(track.id)}
                              disabled={isSavingEdit}
                              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-indigo-600/20"
                            >
                              <Save className="h-3 w-3" />
                              <span>{isSavingEdit ? 'Saving...' : 'Save Changes'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={track.id}
                        className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80 hover:border-zinc-700 transition-all flex flex-col justify-between group"
                        id={`track-card-${track.id}`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h5 className="text-xs font-bold text-zinc-100 group-hover:text-indigo-300 transition-colors">
                              {track.name}
                            </h5>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                title="Edit Course Track"
                                onClick={() => handleStartEditTrack(track)}
                                className="text-zinc-500 hover:text-indigo-400 transition-colors p-1 rounded-md hover:bg-indigo-500/10 cursor-pointer"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                title="Delete Course Track"
                                onClick={() => handleDeleteCourseTrack(track.id, track.name)}
                                className="text-zinc-500 hover:text-red-400 transition-colors p-1 rounded-md hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="text-[11px] text-zinc-400 leading-relaxed line-clamp-3">
                            {track.description}
                          </p>
                        </div>

                        <div className="pt-3 mt-3 border-t border-zinc-800/60 flex items-center justify-between text-[10px] text-zinc-500">
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1 font-medium text-zinc-400">
                              <BookOpen className="h-3 w-3 text-indigo-400" />
                              {trackLessons.length} {trackLessons.length === 1 ? 'lesson' : 'lessons'}
                            </span>
                            {track.authorName && (
                              <span>by {track.authorName}</span>
                            )}
                          </div>

                          <button
                            onClick={() => {
                              setLessonCourseName(track.name);
                              setSubTab('upload-lesson');
                            }}
                            className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <span>Add Lesson</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </motion.div>
      )}

      {/* Subtab Contents: Create User */}
      {subTab === 'create-user' && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-6" 
          id="user-creation-form-panel"
        >
          {/* Header & Mode Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-800/80">
            <div>
              <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-indigo-400" />
                <span>Create & Enroll Users</span>
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Add individual accounts manually or bulk-import multiple users directly into the database via Excel spreadsheet
              </p>
            </div>

            {/* Mode Toggle */}
            <div className="flex items-center gap-1.5 p-1 bg-zinc-950 rounded-xl border border-zinc-800 shrink-0 self-start sm:self-center">
              <button
                type="button"
                id="btn-mode-excel-users"
                onClick={() => {
                  setUserEnrollmentMode('excel');
                  setError('');
                  setSuccess('');
                }}
                className={`py-1.5 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  userEnrollmentMode === 'excel'
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Upload via Excel</span>
                <span className="text-[9px] uppercase tracking-wider font-bold bg-white/20 text-white px-1.5 py-0.2 rounded">
                  Bulk
                </span>
              </button>

              <button
                type="button"
                id="btn-mode-single-user"
                onClick={() => {
                  setUserEnrollmentMode('single');
                  setError('');
                  setSuccess('');
                }}
                className={`py-1.5 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  userEnrollmentMode === 'single'
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Single User Form</span>
              </button>
            </div>
          </div>

          {/* Option A: Excel Bulk Upload */}
          {userEnrollmentMode === 'excel' && (
            <ExcelUserUpload
              onSuccess={(msg) => {
                setSuccess(msg);
                fetchStats();
              }}
              onError={(err) => {
                setError(err);
              }}
              onUsersAdded={() => {
                fetchStats();
              }}
            />
          )}

          {/* Option B: Single User Registration Form */}
          {userEnrollmentMode === 'single' && (
            <div className="space-y-4 max-w-lg pt-2" id="single-user-form-container">
              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-xs font-semibold text-zinc-200 block mb-1">
                  Single Account Registration
                </span>
                <p className="text-[11px] text-zinc-500">
                  Fill in the credentials below to register a single student or instructor into the database.
                </p>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="instructor-user-name">
                      Full Name
                    </label>
                    <input
                      id="instructor-user-name"
                      type="text"
                      required
                      placeholder="e.g. Liam Foster"
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="instructor-user-role">
                      Account Role
                    </label>
                    <select
                      id="instructor-user-role"
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
                      value={userRole}
                      onChange={(e) => setUserRole(e.target.value as 'student' | 'instructor')}
                    >
                      <option value="student">Student Account</option>
                      <option value="instructor">Instructor Console</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="instructor-user-email">
                    Email Address
                  </label>
                  <input
                    id="instructor-user-email"
                    type="email"
                    required
                    placeholder="e.g. student@apex.edu"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors font-mono"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="instructor-user-password">
                    Secure Password
                  </label>
                  <input
                    id="instructor-user-password"
                    type="password"
                    required
                    placeholder="••••••••"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors font-mono"
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                  />
                  <span className="text-[10px] text-zinc-500 block mt-1">Provide a default password of at least 4 characters.</span>
                </div>

                <button
                  id="instructor-user-submit"
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-lg shadow-indigo-600/15"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Register User Account</span>
                </button>
              </form>
            </div>
          )}
        </motion.div>
      )}

      {/* Subtab Contents: Upload / Publish Lesson (Left: Form, Right: Full Course Tracks & Syllabus CRUD) */}
      {subTab === 'upload-lesson' && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
          id="publish-lesson-parent-view"
        >
          {/* Responsive Demarcated Layout: Left Form + Right Syllabus List & CRUD */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Publish / Edit Form (lg:col-span-5) */}
            <div 
              className={`lg:col-span-5 p-6 rounded-2xl bg-zinc-900 border transition-all ${
                editingLessonId || editingQuizId 
                  ? 'border-amber-500/50 shadow-lg shadow-amber-500/5' 
                  : 'border-zinc-800'
              } space-y-5 lg:sticky lg:top-6`}
              id="lesson-upload-form-panel"
            >
              {/* Form Type Selector: Lesson vs Quiz */}
              <div className="flex items-center gap-1.5 p-1 bg-zinc-950 rounded-xl border border-zinc-800">
                <button
                  type="button"
                  id="btn-mode-lesson"
                  onClick={() => {
                    setBuilderMode('lesson');
                    setError('');
                    setSuccess('');
                  }}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    builderMode === 'lesson'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                  }`}
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Lecture / Reading</span>
                </button>

                <button
                  type="button"
                  id="btn-mode-quiz"
                  onClick={() => {
                    setBuilderMode('quiz');
                    setError('');
                    setSuccess('');
                  }}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    builderMode === 'quiz'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                  }`}
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>Quiz Assessment</span>
                </button>
              </div>

              {/* MODE 1: LESSON BUILDER (Video / Reading) */}
              {builderMode === 'lesson' && (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                        {editingLessonId ? (
                          <>
                            <Edit2 className="h-4 w-4 text-amber-400" />
                            <span className="text-amber-300">Edit Syllabus Module</span>
                          </>
                        ) : (
                          <>
                            <PlusCircle className="h-4 w-4 text-indigo-400" />
                            <span>Publish E-Learning Module</span>
                          </>
                        )}
                      </h3>

                      {editingLessonId && (
                        <button
                          type="button"
                          onClick={handleCancelEditLesson}
                          className="text-[11px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1 cursor-pointer bg-zinc-800 hover:bg-zinc-700 px-2 py-0.5 rounded-md transition-colors"
                        >
                          <X className="h-3 w-3" />
                          <span>Cancel Edit</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-400 mt-0.5">
                      {editingLessonId 
                        ? 'Modify the selected lecture or reading module. Changes update immediately across the platform.'
                        : 'Draft video masterclasses or rich article lectures with clean formats'}
                    </p>
                  </div>

                  {/* Active Edit Banner */}
                  {editingLessonId && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 truncate">
                        <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
                        <span className="truncate font-medium">Editing: "{lessonTitle || 'Untitled Module'}"</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelEditLesson}
                        className="text-[10px] underline hover:text-amber-200 cursor-pointer shrink-0 font-semibold"
                      >
                        Reset Form
                      </button>
                    </div>
                  )}

                  <form ref={formRef} onSubmit={handleSaveOrPublishLesson} className="space-y-4" id="publish-lesson-form">
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="lesson-title-input">
                        Lesson Title
                      </label>
                      <input
                        id="lesson-title-input"
                        type="text"
                        required
                        placeholder="e.g. Dynamic Programming & Recursion"
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-100 transition-colors font-semibold"
                        value={lessonTitle}
                        onChange={(e) => setLessonTitle(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="lesson-type-input">
                          Module Format
                        </label>
                        <select
                          id="lesson-type-input"
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer"
                          value={lessonType}
                          onChange={(e) => setLessonType(e.target.value as 'video' | 'article')}
                        >
                          <option value="video">Video Lecture</option>
                          <option value="article">Article Module (Reading)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="lesson-duration-input">
                          Expected Duration
                        </label>
                        <input
                          id="lesson-duration-input"
                          type="text"
                          required
                          placeholder="e.g. 15 mins, 1 hr 10 mins"
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors font-mono"
                          value={lessonDuration}
                          onChange={(e) => setLessonDuration(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Course Track Name Dropdown */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-medium text-zinc-400" htmlFor="lesson-course-select">
                          Course Track Name
                        </label>
                        <button
                          type="button"
                          onClick={() => setSubTab('create-track')}
                          className="text-[10px] text-indigo-400 hover:text-indigo-300 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <FolderPlus className="h-3 w-3" />
                          <span>+ Create Track</span>
                        </button>
                      </div>
                      <select
                        id="lesson-course-select"
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer font-semibold"
                        value={lessonCourseName}
                        onChange={(e) => setLessonCourseName(e.target.value)}
                      >
                        {courseTracks.map((track) => (
                          <option key={track.id} value={track.name}>
                            {track.name}
                          </option>
                        ))}
                        {!courseTracks.some(t => t.name === "General Studies") && (
                          <option value="General Studies">General Studies</option>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="lesson-desc-input">
                        Short Description
                      </label>
                      <textarea
                        id="lesson-desc-input"
                        required
                        rows={2}
                        placeholder="A high-level summary of lesson concepts, benchmarks, and target audiences..."
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors leading-relaxed"
                        value={lessonDesc}
                        onChange={(e) => setLessonDesc(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="lesson-thumb-input">
                        Cover / Thumbnail URL (Optional)
                      </label>
                      <input
                        id="lesson-thumb-input"
                        type="text"
                        placeholder="https://images.unsplash.com/... or blank"
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors font-mono"
                        value={lessonThumbnail}
                        onChange={(e) => setLessonThumbnail(e.target.value)}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-medium text-zinc-400" htmlFor="lesson-content-input">
                          {lessonType === 'video' ? 'YouTube Embed / Iframe Video URL' : 'Rich Article Markdown Content'}
                        </label>
                        <span className="text-[10px] text-zinc-500">
                          {lessonType === 'video' ? 'Requires embed URL' : 'Markdown syntax'}
                        </span>
                      </div>
                      
                      {lessonType === 'video' ? (
                        <div className="space-y-2">
                          <input
                            id="lesson-content-input"
                            type="text"
                            required
                            placeholder="e.g. https://www.youtube.com/embed/dQw4w9WgXcQ"
                            className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors font-mono"
                            value={lessonContent}
                            onChange={(e) => setLessonContent(e.target.value)}
                          />
                          <div className="p-2.5 bg-zinc-950 rounded-xl border border-zinc-850 text-[10px] text-zinc-500 leading-relaxed">
                            Ensure you use the iframe embed URL containing <code className="bg-zinc-900 px-1 py-0.5 rounded text-zinc-400 font-mono">/embed/...</code> for responsive playback.
                          </div>
                        </div>
                      ) : (
                        <textarea
                          id="lesson-content-input"
                          required
                          rows={6}
                          placeholder="# Enter Markdown Headings&#10;&#10;Draft your reading material here. Format with headers, bullet points, and code blocks."
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors font-mono leading-relaxed"
                          value={lessonContent}
                          onChange={(e) => setLessonContent(e.target.value)}
                        />
                      )}
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        id="lesson-upload-submit"
                        type="submit"
                        disabled={isSubmittingLesson}
                        className={`flex-1 px-5 py-2.5 rounded-xl font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-lg disabled:opacity-50 ${
                          editingLessonId
                            ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/20'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'
                        }`}
                      >
                        {editingLessonId ? (
                          <>
                            <Save className="h-4 w-4" />
                            <span>{isSubmittingLesson ? 'Updating Module...' : 'Update Module'}</span>
                          </>
                        ) : (
                          <>
                            <PlusCircle className="h-4 w-4" />
                            <span>{isSubmittingLesson ? 'Publishing...' : 'Publish Course Module'}</span>
                          </>
                        )}
                      </button>

                      {editingLessonId && (
                        <button
                          type="button"
                          onClick={handleCancelEditLesson}
                          disabled={isSubmittingLesson}
                          className="px-4 py-2.5 rounded-xl border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              )}

              {/* MODE 2: QUIZ ASSESSMENT BUILDER */}
              {builderMode === 'quiz' && (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                        {editingQuizId ? (
                          <>
                            <Edit2 className="h-4 w-4 text-amber-400" />
                            <span className="text-amber-300">Edit Quiz Assessment</span>
                          </>
                        ) : (
                          <>
                            <HelpCircle className="h-4 w-4 text-amber-400" />
                            <span>Create Quiz Assessment</span>
                          </>
                        )}
                      </h3>

                      {editingQuizId && (
                        <button
                          type="button"
                          onClick={handleCancelEditQuiz}
                          className="text-[11px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1 cursor-pointer bg-zinc-800 hover:bg-zinc-700 px-2 py-0.5 rounded-md transition-colors"
                        >
                          <X className="h-3 w-3" />
                          <span>Cancel Edit</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-400 mt-0.5">
                      {editingQuizId
                        ? 'Update assessment questions, choices, passing thresholds, and answer explanations.'
                        : 'Build interactive multiple-choice benchmark tests to evaluate student comprehension.'}
                    </p>
                  </div>

                  {/* Active Edit Banner */}
                  {editingQuizId && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 truncate">
                        <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
                        <span className="truncate font-medium">Editing Quiz: "{quizTitle || 'Untitled Quiz'}"</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelEditQuiz}
                        className="text-[10px] underline hover:text-amber-200 cursor-pointer shrink-0 font-semibold"
                      >
                        Reset Form
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleSaveOrPublishQuiz} className="space-y-4" id="quiz-builder-form">
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="quiz-title-input">
                        Quiz Title
                      </label>
                      <input
                        id="quiz-title-input"
                        type="text"
                        required
                        placeholder="e.g. Communication Ethics Assessment"
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-100 transition-colors font-semibold"
                        value={quizTitle}
                        onChange={(e) => setQuizTitle(e.target.value)}
                      />
                    </div>

                    {/* Course Track & Duration / Passing Score */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="quiz-course-select">
                          Course Track
                        </label>
                        <select
                          id="quiz-course-select"
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-2.5 py-2 text-xs text-zinc-200 transition-colors cursor-pointer font-semibold"
                          value={quizCourseName}
                          onChange={(e) => setQuizCourseName(e.target.value)}
                        >
                          {courseTracks.map((track) => (
                            <option key={track.id} value={track.name}>
                              {track.name}
                            </option>
                          ))}
                          {!courseTracks.some(t => t.name === "General Studies") && (
                            <option value="General Studies">General Studies</option>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="quiz-duration-input">
                          Duration
                        </label>
                        <input
                          id="quiz-duration-input"
                          type="text"
                          required
                          placeholder="e.g. 15 mins"
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-3 py-2 text-xs text-zinc-200 transition-colors font-mono"
                          value={quizDuration}
                          onChange={(e) => setQuizDuration(e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="quiz-pass-input">
                          Pass Score (%)
                        </label>
                        <input
                          id="quiz-pass-input"
                          type="number"
                          min={1}
                          max={100}
                          required
                          placeholder="70"
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-3 py-2 text-xs text-zinc-200 transition-colors font-mono"
                          value={quizPassingScore}
                          onChange={(e) => setQuizPassingScore(Number(e.target.value))}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1" htmlFor="quiz-desc-input">
                        Short Description / Syllabus Scope
                      </label>
                      <textarea
                        id="quiz-desc-input"
                        required
                        rows={2}
                        placeholder="Topics evaluated, prerequisites, and milestone criteria..."
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors leading-relaxed"
                        value={quizDesc}
                        onChange={(e) => setQuizDesc(e.target.value)}
                      />
                    </div>

                    {/* Questions Builder Section */}
                    <div className="space-y-3 pt-2 border-t border-zinc-800">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                          <ListOrdered className="h-3.5 w-3.5 text-amber-400" />
                          <span>Quiz Questions ({quizQuestions.length})</span>
                        </h4>

                        <button
                          type="button"
                          onClick={handleAddQuestion}
                          className="px-2.5 py-1 rounded-lg bg-amber-600/10 hover:bg-amber-600/20 text-amber-400 border border-amber-500/30 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add Question</span>
                        </button>
                      </div>

                      <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
                        {quizQuestions.map((q, qIdx) => (
                          <div 
                            key={q.id || qIdx}
                            className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1 font-mono">
                                <span>Question #{qIdx + 1}</span>
                              </span>

                              {quizQuestions.length > 1 && (
                                <button
                                  type="button"
                                  title="Remove this question"
                                  onClick={() => handleRemoveQuestion(qIdx)}
                                  className="text-zinc-500 hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                                >
                                  <Trash className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>

                            {/* Question prompt */}
                            <div>
                              <input
                                type="text"
                                required
                                placeholder="Enter question prompt..."
                                value={q.question}
                                onChange={(e) => handleQuestionTextChange(qIdx, e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-750 focus:border-amber-500 focus:outline-none rounded-lg px-3 py-1.5 text-xs text-zinc-100 font-medium"
                              />
                            </div>

                            {/* Options List */}
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-medium text-zinc-400 block">
                                Choice Options (Select radio to designate the correct answer):
                              </span>
                              {q.options.map((opt, optIdx) => {
                                const isCorrect = q.correctIndex === optIdx;
                                return (
                                  <div key={optIdx} className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      title={isCorrect ? 'Marked as Correct Answer' : 'Click to mark as Correct Answer'}
                                      onClick={() => handleSetCorrectOption(qIdx, optIdx)}
                                      className={`h-5 w-5 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold border transition-colors cursor-pointer ${
                                        isCorrect
                                          ? 'bg-emerald-500 text-black border-emerald-400 shadow-sm'
                                          : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-emerald-500'
                                      }`}
                                    >
                                      {isCorrect ? '✓' : String.fromCharCode(65 + optIdx)}
                                    </button>

                                    <input
                                      type="text"
                                      required
                                      placeholder={`Option ${String.fromCharCode(65 + optIdx)} text...`}
                                      value={opt}
                                      onChange={(e) => handleOptionTextChange(qIdx, optIdx, e.target.value)}
                                      className={`flex-1 bg-zinc-900 border rounded-lg px-2.5 py-1 text-xs text-zinc-200 transition-colors ${
                                        isCorrect ? 'border-emerald-500/60 bg-emerald-950/20' : 'border-zinc-800 focus:border-amber-500'
                                      }`}
                                    />

                                    {q.options.length > 2 && (
                                      <button
                                        type="button"
                                        title="Remove option"
                                        onClick={() => handleRemoveOption(qIdx, optIdx)}
                                        className="text-zinc-600 hover:text-red-400 p-1 cursor-pointer"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    )}
                                  </div>
                                );
                              })}

                              {q.options.length < 6 && (
                                <button
                                  type="button"
                                  onClick={() => handleAddOption(qIdx)}
                                  className="text-[10px] text-zinc-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer pt-1 font-medium"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>+ Add Another Option</span>
                                </button>
                              )}
                            </div>

                            {/* Explanation field */}
                            <div>
                              <input
                                type="text"
                                placeholder="Explanation / Reason for correct answer (Optional)..."
                                value={q.explanation || ''}
                                onChange={(e) => handleExplanationChange(qIdx, e.target.value)}
                                className="w-full bg-zinc-900/60 border border-zinc-800/80 focus:border-amber-500 focus:outline-none rounded-lg px-2.5 py-1 text-[11px] text-zinc-400 italic"
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={handleAddQuestion}
                        className="w-full py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-dashed border-zinc-700 text-zinc-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 text-amber-400" />
                        <span>Add Another Question</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        id="quiz-builder-submit"
                        type="submit"
                        disabled={isSubmittingQuiz}
                        className={`flex-1 px-5 py-2.5 rounded-xl font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-lg disabled:opacity-50 ${
                          editingQuizId
                            ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/20'
                            : 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/20'
                        }`}
                      >
                        {editingQuizId ? (
                          <>
                            <Save className="h-4 w-4" />
                            <span>{isSubmittingQuiz ? 'Updating Quiz...' : 'Update Quiz Assessment'}</span>
                          </>
                        ) : (
                          <>
                            <HelpCircle className="h-4 w-4" />
                            <span>{isSubmittingQuiz ? 'Publishing...' : 'Publish Quiz Assessment'}</span>
                          </>
                        )}
                      </button>

                      {editingQuizId && (
                        <button
                          type="button"
                          onClick={handleCancelEditQuiz}
                          disabled={isSubmittingQuiz}
                          className="px-4 py-2.5 rounded-xl border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Full List of Course Tracks and their Syllabus Lectures, Reading, and Quizzes (CRUD) */}
            <div 
              className="lg:col-span-7 p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5"
              id="course-tracks-and-syllabus-panel"
            >
              {/* Header & Overview */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                    <Layers className="h-4 w-4 text-indigo-400" />
                    <span>Course Tracks & Syllabus Curriculum</span>
                  </h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Full catalog of registered Course Tracks, structured Lectures, Reading materials & Quizzes with complete CRUD controls.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onRefreshLessons();
                      fetchCourseTracks();
                      fetchQuizzes();
                    }}
                    title="Refresh Catalog"
                    className="p-2 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubTab('create-track')}
                    className="px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-indigo-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    <span>+ New Track</span>
                  </button>
                </div>
              </div>

              {/* Search and Format Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Search Bar */}
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search tracks, lectures, readings, or quizzes..."
                    value={syllabusSearchQuery}
                    onChange={(e) => setSyllabusSearchQuery(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl pl-8 pr-8 py-2 text-xs text-zinc-200 placeholder-zinc-600 transition-colors"
                  />
                  {syllabusSearchQuery && (
                    <button
                      onClick={() => setSyllabusSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Format Filter Tabs */}
                <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-xs shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSyllabusTypeFilter('all')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                      syllabusTypeFilter === 'all'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    All ({lessons.length + quizzes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSyllabusTypeFilter('video')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                      syllabusTypeFilter === 'video'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Video className="h-3 w-3" />
                    <span>Lectures ({lessons.filter(l => l.type === 'video').length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSyllabusTypeFilter('article')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                      syllabusTypeFilter === 'article'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <BookOpen className="h-3 w-3" />
                    <span>Readings ({lessons.filter(l => l.type === 'article').length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSyllabusTypeFilter('quiz')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                      syllabusTypeFilter === 'quiz'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <HelpCircle className="h-3 w-3" />
                    <span>Quizzes ({quizzes.length})</span>
                  </button>
                </div>
              </div>

              {/* List of Tracks & Syllabus Items */}
              {(() => {
                // Determine all unique tracks (from courseTracks + any orphan tracks in lessons/quizzes)
                const allTrackNames = new Set<string>(courseTracks.map((t) => t.name));
                lessons.forEach((l) => {
                  if (l.courseName) allTrackNames.add(l.courseName);
                });
                quizzes.forEach((q) => {
                  if (q.courseName) allTrackNames.add(q.courseName);
                });
                if (allTrackNames.size === 0) allTrackNames.add('General Studies');

                // Build track objects
                const fullTracksList = Array.from(allTrackNames).map((name: string) => {
                  const existing = courseTracks.find((t) => t.name.toLowerCase() === name.toLowerCase());
                  return (
                    existing || {
                      id: `track-${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
                      name,
                      description: 'Academic course curriculum grouping standard syllabus modules and benchmark assessments.',
                      createdAt: new Date().toISOString()
                    }
                  );
                });

                // Filter syllabus by search & format
                const q = syllabusSearchQuery.toLowerCase().trim();

                const filteredTracksWithItems = fullTracksList.map((track) => {
                  const trackLessons = lessons.filter(
                    (l) => (l.courseName || 'General Studies').toLowerCase() === track.name.toLowerCase()
                  );

                  const trackQuizzes = quizzes.filter(
                    (qz) => (qz.courseName || 'General Studies').toLowerCase() === track.name.toLowerCase()
                  );

                  const filteredLessons = trackLessons.filter((l) => {
                    if (syllabusTypeFilter === 'quiz') return false;
                    const matchesType = syllabusTypeFilter === 'all' || l.type === syllabusTypeFilter;
                    if (!matchesType) return false;

                    if (!q) return true;
                    return (
                      l.title.toLowerCase().includes(q) ||
                      l.description.toLowerCase().includes(q) ||
                      (l.authorName && l.authorName.toLowerCase().includes(q)) ||
                      track.name.toLowerCase().includes(q)
                    );
                  });

                  const filteredQuizzes = trackQuizzes.filter((qz) => {
                    if (syllabusTypeFilter === 'video' || syllabusTypeFilter === 'article') return false;

                    if (!q) return true;
                    return (
                      qz.title.toLowerCase().includes(q) ||
                      qz.description.toLowerCase().includes(q) ||
                      (qz.authorName && qz.authorName.toLowerCase().includes(q)) ||
                      track.name.toLowerCase().includes(q)
                    );
                  });

                  const trackMatchesSearch = q 
                    ? track.name.toLowerCase().includes(q) || track.description.toLowerCase().includes(q) 
                    : true;

                  const hasVisibleContent = filteredLessons.length > 0 || filteredQuizzes.length > 0;

                  return {
                    track,
                    allCount: trackLessons.length + trackQuizzes.length,
                    filteredLessons,
                    filteredQuizzes,
                    trackLessons,
                    trackQuizzes,
                    showTrack: trackMatchesSearch || hasVisibleContent
                  };
                }).filter(item => item.showTrack);

                if (filteredTracksWithItems.length === 0) {
                  return (
                    <div className="py-12 text-center rounded-xl bg-zinc-950/60 border border-zinc-800/60 p-6">
                      <Layers className="h-8 w-8 text-zinc-600 mx-auto mb-2 opacity-70" />
                      <p className="text-xs font-semibold text-zinc-300">
                        {syllabusSearchQuery || syllabusTypeFilter !== 'all'
                          ? 'No syllabus lectures, reading modules, or quizzes match your filter'
                          : 'No Course Tracks or Syllabus items found'}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-1 max-w-sm mx-auto">
                        {syllabusSearchQuery || syllabusTypeFilter !== 'all'
                          ? 'Try adjusting your search keywords or switching back to "All" formats.'
                          : 'Use the form on the left to publish your first lecture, reading module, or quiz assessment.'}
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="space-y-4 pt-1" id="tracks-syllabus-accordion-container">
                    {filteredTracksWithItems.map(({ track, filteredLessons, filteredQuizzes, trackLessons, trackQuizzes }) => {
                      const isCollapsed = collapsedTracks[track.id];
                      const isEditingThisTrack = editingTrackId === track.id;
                      const videoLessonsCount = trackLessons.filter(l => l.type === 'video').length;
                      const articleLessonsCount = trackLessons.filter(l => l.type === 'article').length;
                      const quizCount = trackQuizzes.length;

                      return (
                        <div
                          key={track.id}
                          className="rounded-xl bg-zinc-950/80 border border-zinc-800/90 overflow-hidden transition-all shadow-sm"
                          id={`syllabus-track-block-${track.id}`}
                        >
                          {/* Track Header Card */}
                          <div className="p-4 bg-zinc-950 border-b border-zinc-850/80 flex flex-col gap-2">
                            {isEditingThisTrack ? (
                              /* Inline Track Editing */
                              <div className="space-y-3 p-2 bg-zinc-900/90 rounded-xl border border-indigo-500/50">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
                                    <Edit2 className="h-3.5 w-3.5" />
                                    <span>Edit Course Track Metadata</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={handleCancelEditTrack}
                                    className="text-zinc-400 hover:text-zinc-200 cursor-pointer"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={editTrackName}
                                    onChange={(e) => setEditTrackName(e.target.value)}
                                    placeholder="Track Name"
                                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 font-semibold"
                                  />
                                  <textarea
                                    rows={2}
                                    value={editTrackDesc}
                                    onChange={(e) => setEditTrackDesc(e.target.value)}
                                    placeholder="Track Description"
                                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200"
                                  />
                                </div>
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={handleCancelEditTrack}
                                    disabled={isSavingEdit}
                                    className="px-2.5 py-1 rounded-md border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveEditTrack(track.id)}
                                    disabled={isSavingEdit}
                                    className="px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Save className="h-3 w-3" />
                                    <span>{isSavingEdit ? 'Saving...' : 'Save Track'}</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              /* Standard Track Header */
                              <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                                      <Layers className="h-3.5 w-3.5 text-indigo-400" />
                                      <span>{track.name}</span>
                                    </h4>

                                    {/* Track Badges */}
                                    <div className="flex items-center gap-1.5 text-[10px] flex-wrap">
                                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-medium">
                                        {videoLessonsCount} Lectures
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                                        {articleLessonsCount} Readings
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium">
                                        {quizCount} Quizzes
                                      </span>
                                    </div>
                                  </div>

                                  <p className="text-[11px] text-zinc-400 leading-relaxed line-clamp-2">
                                    {track.description}
                                  </p>
                                </div>

                                {/* Track Action Controls (CRUD) */}
                                <div className="flex items-center gap-1 shrink-0 pt-0.5">
                                  <button
                                    type="button"
                                    title="Add Lecture or Reading to this Track"
                                    onClick={() => {
                                      setBuilderMode('lesson');
                                      setLessonCourseName(track.name);
                                      if (formRef.current) {
                                        formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                      }
                                    }}
                                    className="p-1.5 rounded-lg bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                                  >
                                    <PlusCircle className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline text-[10px]">Add Module</span>
                                  </button>

                                  <button
                                    type="button"
                                    title="Add Quiz Assessment to this Track"
                                    onClick={() => {
                                      setBuilderMode('quiz');
                                      setQuizCourseName(track.name);
                                      if (formRef.current) {
                                        formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                      }
                                    }}
                                    className="p-1.5 rounded-lg bg-amber-600/10 hover:bg-amber-600/20 text-amber-400 border border-amber-500/20 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                                  >
                                    <HelpCircle className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline text-[10px]">Add Quiz</span>
                                  </button>

                                  <button
                                    type="button"
                                    title="Edit Track Title & Description"
                                    onClick={() => handleStartEditTrack(track)}
                                    className="p-1.5 rounded-lg text-zinc-500 hover:text-indigo-400 hover:bg-zinc-800 transition-colors cursor-pointer"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </button>

                                  {courseTracks.some(t => t.id === track.id) && (
                                    <button
                                      type="button"
                                      title="Delete Track"
                                      onClick={() => handleDeleteCourseTrack(track.id, track.name)}
                                      className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    title={isCollapsed ? 'Expand Syllabus' : 'Collapse Syllabus'}
                                    onClick={() => toggleTrackCollapse(track.id)}
                                    className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors cursor-pointer ml-1"
                                  >
                                    {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Syllabus Content (Lectures, Readings & Quizzes) */}
                          {!isCollapsed && (
                            <div className="p-3 bg-zinc-900/40 space-y-4">
                              {/* 1. Lectures & Readings */}
                              {(syllabusTypeFilter === 'all' || syllabusTypeFilter === 'video' || syllabusTypeFilter === 'article') && (
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 px-1">
                                    <span className="flex items-center gap-1.5">
                                      <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
                                      <span>Lectures & Reading Modules ({filteredLessons.length})</span>
                                    </span>
                                  </div>

                                  {filteredLessons.length === 0 ? (
                                    <div className="py-4 px-3 text-center rounded-lg bg-zinc-950/40 border border-dashed border-zinc-850">
                                      <p className="text-[11px] text-zinc-500">
                                        No lectures or reading modules found in this track.
                                      </p>
                                    </div>
                                  ) : (
                                    <div className="space-y-2">
                                      {filteredLessons.map((lesson, idx) => {
                                        const isBeingEdited = editingLessonId === lesson.id;

                                        return (
                                          <div
                                            key={lesson.id}
                                            className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                              isBeingEdited
                                                ? 'bg-amber-500/10 border-amber-500/40 shadow-sm shadow-amber-500/10'
                                                : 'bg-zinc-950/90 border-zinc-800 hover:border-zinc-700'
                                            }`}
                                            id={`syllabus-lesson-row-${lesson.id}`}
                                          >
                                            {/* Left Info */}
                                            <div className="space-y-1 flex-1 min-w-0">
                                              <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-[10px] font-mono text-zinc-500">
                                                  #{idx + 1}
                                                </span>

                                                {lesson.type === 'video' ? (
                                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
                                                    <Video className="h-3 w-3" />
                                                    <span>Video Lecture</span>
                                                  </span>
                                                ) : (
                                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                    <BookOpen className="h-3 w-3" />
                                                    <span>Reading Module</span>
                                                  </span>
                                                )}

                                                <span className="text-xs font-bold text-zinc-100 truncate">
                                                  {lesson.title}
                                                </span>

                                                {isBeingEdited && (
                                                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                                    Currently Editing
                                                  </span>
                                                )}
                                              </div>

                                              <p className="text-[11px] text-zinc-400 line-clamp-1">
                                                {lesson.description}
                                              </p>

                                              <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-medium">
                                                <span className="flex items-center gap-1">
                                                  <Clock className="h-3 w-3 text-zinc-500" />
                                                  <span>{lesson.duration}</span>
                                                </span>
                                                {lesson.authorName && (
                                                  <span>• by {lesson.authorName}</span>
                                                )}
                                              </div>
                                            </div>

                                            {/* Right Action Controls (CRUD) */}
                                            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center border-t sm:border-t-0 pt-2 sm:pt-0 border-zinc-800/60">
                                              <button
                                                type="button"
                                                title="Inspect & Preview Module"
                                                onClick={() => setPreviewLesson(lesson)}
                                                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                                              >
                                                <Eye className="h-3.5 w-3.5 text-zinc-400" />
                                                <span className="text-[11px]">Preview</span>
                                              </button>

                                              <button
                                                type="button"
                                                title="Edit Syllabus Module"
                                                onClick={() => {
                                                  setBuilderMode('lesson');
                                                  handleStartEditLesson(lesson);
                                                }}
                                                className={`px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                                                  isBeingEdited
                                                    ? 'bg-amber-600 text-white border-amber-500'
                                                    : 'bg-zinc-900 hover:bg-indigo-950/40 border-zinc-800 hover:border-indigo-500/40 text-zinc-300 hover:text-indigo-300'
                                                }`}
                                              >
                                                <Edit2 className="h-3.5 w-3.5" />
                                                <span className="text-[11px]">{isBeingEdited ? 'Editing' : 'Edit'}</span>
                                              </button>

                                              <button
                                                type="button"
                                                title="Delete Module"
                                                onClick={() => handleDeleteLesson(lesson.id, lesson.title)}
                                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-red-500/10 border border-zinc-800 hover:border-red-500/30 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                                              >
                                                <Trash2 className="h-3.5 w-3.5" />
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* 2. Track Quizzes & Assessments (CRUD) */}
                              {(syllabusTypeFilter === 'all' || syllabusTypeFilter === 'quiz') && (
                                <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 px-1">
                                    <span className="flex items-center gap-1.5">
                                      <HelpCircle className="h-3.5 w-3.5 text-amber-400" />
                                      <span className="text-zinc-200">Track Quizzes & Assessments ({filteredQuizzes.length})</span>
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setBuilderMode('quiz');
                                        setQuizCourseName(track.name);
                                        if (formRef.current) {
                                          formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                        }
                                      }}
                                      className="text-[10px] text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                                    >
                                      <Plus className="h-3 w-3" />
                                      <span>+ Add Quiz</span>
                                    </button>
                                  </div>

                                  {filteredQuizzes.length === 0 ? (
                                    <div className="py-4 px-3 text-center rounded-lg bg-zinc-950/40 border border-dashed border-zinc-850 flex flex-col items-center justify-center gap-1.5">
                                      <p className="text-[11px] text-zinc-500">
                                        No quiz assessments published for this course track yet.
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setBuilderMode('quiz');
                                          setQuizCourseName(track.name);
                                          if (formRef.current) {
                                            formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                          }
                                        }}
                                        className="text-[11px] text-amber-400 hover:text-amber-300 hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <PlusCircle className="h-3 w-3" />
                                        <span>Create first benchmark quiz for {track.name}</span>
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="space-y-2">
                                      {filteredQuizzes.map((quiz, qIdx) => {
                                        const isBeingEdited = editingQuizId === quiz.id;

                                        return (
                                          <div
                                            key={quiz.id}
                                            className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                              isBeingEdited
                                                ? 'bg-amber-500/10 border-amber-500/50 shadow-sm shadow-amber-500/10'
                                                : 'bg-zinc-950/90 border-amber-500/20 hover:border-amber-500/40'
                                            }`}
                                            id={`syllabus-quiz-row-${quiz.id}`}
                                          >
                                            {/* Left Quiz Info */}
                                            <div className="space-y-1 flex-1 min-w-0">
                                              <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-[10px] font-mono text-zinc-500">
                                                  Q#{qIdx + 1}
                                                </span>

                                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                                  <HelpCircle className="h-3 w-3" />
                                                  <span>Quiz Assessment</span>
                                                </span>

                                                <span className="text-xs font-bold text-zinc-100 truncate">
                                                  {quiz.title}
                                                </span>

                                                {isBeingEdited && (
                                                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                                    Currently Editing
                                                  </span>
                                                )}
                                              </div>

                                              <p className="text-[11px] text-zinc-400 line-clamp-1">
                                                {quiz.description}
                                              </p>

                                              <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-medium flex-wrap">
                                                <span className="flex items-center gap-1 font-semibold text-amber-400">
                                                  <Award className="h-3 w-3" />
                                                  <span>{quiz.questions?.length || 0} Questions</span>
                                                </span>
                                                <span className="flex items-center gap-1">
                                                  <Clock className="h-3 w-3 text-zinc-500" />
                                                  <span>{quiz.duration || '15 mins'}</span>
                                                </span>
                                                <span className="px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300 font-mono">
                                                  {quiz.passingScore ?? 70}% Pass Threshold
                                                </span>
                                                {quiz.authorName && (
                                                  <span>• by {quiz.authorName}</span>
                                                )}
                                              </div>
                                            </div>

                                            {/* Right Action Controls (CRUD) */}
                                            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center border-t sm:border-t-0 pt-2 sm:pt-0 border-zinc-800/60">
                                              <button
                                                type="button"
                                                title="Preview / Test Quiz"
                                                onClick={() => setPreviewQuiz(quiz)}
                                                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                                              >
                                                <Eye className="h-3.5 w-3.5 text-zinc-400" />
                                                <span className="text-[11px]">Preview</span>
                                              </button>

                                              <button
                                                type="button"
                                                title="Edit Quiz Assessment"
                                                onClick={() => handleStartEditQuiz(quiz)}
                                                className={`px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                                                  isBeingEdited
                                                    ? 'bg-amber-600 text-white border-amber-500'
                                                    : 'bg-zinc-900 hover:bg-amber-950/40 border-zinc-800 hover:border-amber-500/40 text-zinc-300 hover:text-amber-300'
                                                }`}
                                              >
                                                <Edit2 className="h-3.5 w-3.5" />
                                                <span className="text-[11px]">{isBeingEdited ? 'Editing' : 'Edit'}</span>
                                              </button>

                                              <button
                                                type="button"
                                                title="Delete Quiz"
                                                onClick={() => handleDeleteQuiz(quiz.id, quiz.title)}
                                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-red-500/10 border border-zinc-800 hover:border-red-500/30 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                                              >
                                                <Trash2 className="h-3.5 w-3.5" />
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        </motion.div>
      )}

      {/* Lesson Preview Modal */}
      <AnimatePresence>
        {previewLesson && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
              id="lesson-preview-modal"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-zinc-800 flex items-start justify-between gap-4 bg-zinc-950">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {previewLesson.type === 'video' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
                        <Video className="h-3 w-3" />
                        <span>Video Masterclass</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <BookOpen className="h-3 w-3" />
                        <span>Reading Article</span>
                      </span>
                    )}

                    <span className="text-[10px] font-medium text-zinc-400 px-2 py-0.5 rounded-md bg-zinc-800">
                      {previewLesson.courseName || 'General Studies'}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {previewLesson.duration}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-zinc-100">
                    {previewLesson.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {previewLesson.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewLesson(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-4 flex-1">
                {previewLesson.type === 'video' ? (
                  <div className="space-y-4">
                    <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black border border-zinc-800 shadow-lg">
                      <iframe
                        src={previewLesson.content}
                        title={previewLesson.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono break-all p-2 rounded-lg bg-zinc-950 border border-zinc-850">
                      Source Embed URL: {previewLesson.content}
                    </div>
                  </div>
                ) : (
                  <div className="p-6 rounded-xl bg-zinc-950 border border-zinc-850 space-y-3">
                    {previewLesson.content.split('\n').map((paragraph, pIdx) => {
                      const trimmed = paragraph.trim();
                      if (!trimmed) return <div key={pIdx} className="h-2" />;
                      if (trimmed.startsWith('# ')) {
                        return <h2 key={pIdx} className="text-base font-bold text-indigo-400 mt-2">{trimmed.slice(2)}</h2>;
                      }
                      if (trimmed.startsWith('## ')) {
                        return <h3 key={pIdx} className="text-sm font-bold text-zinc-100 mt-2">{trimmed.slice(3)}</h3>;
                      }
                      if (trimmed.startsWith('- ')) {
                        return (
                          <div key={pIdx} className="flex items-start gap-2 text-xs text-zinc-300 ml-2">
                            <span className="text-indigo-400">•</span>
                            <span>{trimmed.slice(2)}</span>
                          </div>
                        );
                      }
                      return (
                        <p key={pIdx} className="text-xs text-zinc-300 leading-relaxed">
                          {trimmed}
                        </p>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-zinc-800 flex items-center justify-between bg-zinc-950">
                <span className="text-[11px] text-zinc-500">
                  Published by {previewLesson.authorName || 'Instructor'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const lessonToEdit = previewLesson;
                      setPreviewLesson(null);
                      setBuilderMode('lesson');
                      handleStartEditLesson(lessonToEdit);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-indigo-600/20"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Edit in Form</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewLesson(null)}
                    className="px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quiz Preview & Inspection Modal */}
      <AnimatePresence>
        {previewQuiz && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
              id="quiz-preview-modal"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-zinc-800 flex items-start justify-between gap-4 bg-zinc-950">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      <HelpCircle className="h-3 w-3" />
                      <span>Quiz Assessment</span>
                    </span>

                    <span className="text-[10px] font-medium text-zinc-400 px-2 py-0.5 rounded-md bg-zinc-800">
                      {previewQuiz.courseName || 'General Studies'}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">
                      {previewQuiz.duration || '15 mins'}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                      Passing: {previewQuiz.passingScore ?? 70}%
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-zinc-100">
                    {previewQuiz.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {previewQuiz.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewQuiz(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body: Question Assessment Breakdown */}
              <div className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-800/80 text-xs font-semibold text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <ListOrdered className="h-4 w-4 text-amber-400" />
                    <span>Evaluation Questions ({previewQuiz.questions?.length || 0})</span>
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    Correct answers marked with green badge
                  </span>
                </div>

                {previewQuiz.questions && previewQuiz.questions.length > 0 ? (
                  <div className="space-y-4">
                    {previewQuiz.questions.map((q, idx) => (
                      <div key={q.id || idx} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                        <div className="flex items-start gap-2">
                          <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono text-xs font-bold shrink-0">
                            Q{idx + 1}
                          </span>
                          <h4 className="text-xs font-bold text-zinc-100 leading-relaxed">
                            {q.question}
                          </h4>
                        </div>

                        {/* Options */}
                        <div className="space-y-1.5 pl-6">
                          {q.options.map((opt, optIdx) => {
                            const isCorrect = q.correctIndex === optIdx;
                            return (
                              <div
                                key={optIdx}
                                className={`p-2.5 rounded-lg border text-xs flex items-center gap-2.5 ${
                                  isCorrect
                                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200 font-medium'
                                    : 'bg-zinc-900/60 border-zinc-800 text-zinc-400'
                                }`}
                              >
                                <span
                                  className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                    isCorrect
                                      ? 'bg-emerald-500 text-black'
                                      : 'bg-zinc-800 text-zinc-400'
                                  }`}
                                >
                                  {isCorrect ? '✓' : String.fromCharCode(65 + optIdx)}
                                </span>
                                <span className="flex-1">{opt}</span>
                                {isCorrect && (
                                  <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 shrink-0">
                                    Correct Answer
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Explanation */}
                        {q.explanation && (
                          <div className="mt-2 pl-6 text-[11px] text-zinc-400 italic bg-zinc-900/40 p-2.5 rounded-lg border border-zinc-850">
                            <span className="font-semibold text-zinc-300 not-italic">Rationale: </span>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 text-center py-6">
                    No questions populated for this quiz yet.
                  </p>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-zinc-800 flex items-center justify-between bg-zinc-950">
                <span className="text-[11px] text-zinc-500">
                  Authored by {previewQuiz.authorName || 'Instructor'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const quizToEdit = previewQuiz;
                      setPreviewQuiz(null);
                      handleStartEditQuiz(quizToEdit);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-amber-600/20"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Edit in Form</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewQuiz(null)}
                    className="px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
