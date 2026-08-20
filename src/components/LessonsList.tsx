import React, { useState, useEffect } from 'react';
import { Lesson, UserProgress, Course, CourseTrack } from '../types';
import { 
  Search, 
  Video, 
  FileText, 
  Clock, 
  CheckCircle2, 
  Play, 
  BookOpen, 
  HelpCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Award,
  Download,
  Send,
  MessageSquare,
  ChevronRight,
  X,
  Check,
  AlertCircle,
  Eye,
  ListChecks,
  GraduationCap,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import { api } from '../lib/api';
import { QUIZZES } from '../data/quizzes';

interface LessonsListProps {
  lessons: Lesson[];
  progress: UserProgress[];
  onSelectLesson: (lesson: Lesson) => void;
}

interface QuestionAnswer {
  id: string;
  question: string;
  answer: string;
  authorName: string;
  createdAt: string;
}

export default function LessonsList({ lessons, progress, onSelectLesson }: LessonsListProps) {
  const [search, setSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [newQuestion, setNewQuestion] = useState('');
  const [submittingQA, setSubmittingQA] = useState(false);
  
  // Tab/Quiz states
  const [activeTab, setActiveTab] = useState<'qa' | 'quiz'>('qa');
  const [selectedAnswers, setSelectedAnswers] = useState<{ [questionId: string]: number }>({});
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [quizPassed, setQuizPassed] = useState<boolean>(false);
  const [tracks, setTracks] = useState<CourseTrack[]>([]);
  const [hoveredPreviewCourseId, setHoveredPreviewCourseId] = useState<string | null>(null);

  useEffect(() => {
    api.getCourseTracks().then(t => setTracks(t)).catch(() => {});
  }, [lessons]);

  // Load and sync quiz state when selectedCourse changes
  useEffect(() => {
    if (selectedCourse) {
      setActiveTab('qa');
      const activeUser = api.getCurrentUser();
      if (activeUser) {
        const quizPassKey = `apex_quiz_passed_${activeUser.id}_${selectedCourse.title}`;
        const savedQuiz = localStorage.getItem(quizPassKey);
        if (savedQuiz) {
          const parsed = JSON.parse(savedQuiz);
          setQuizSubmitted(true);
          setQuizScore(parsed.score);
          setQuizPassed(parsed.passed);
          setSelectedAnswers(parsed.answers || {});
        } else {
          setQuizSubmitted(false);
          setQuizScore(null);
          setQuizPassed(false);
          setSelectedAnswers({});
        }
      }
    }
  }, [selectedCourse]);

  // Handle Quiz Submission
  const handleSubmitQuiz = () => {
    if (!selectedCourse) return;
    const questions = QUIZZES[selectedCourse.title];
    if (!questions) return;

    let score = 0;
    questions.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctIndex) {
        score++;
      }
    });

    const passed = score >= 6; // >= 6 correct answers out of 10 is > 50%
    setQuizScore(score);
    setQuizSubmitted(true);
    setQuizPassed(passed);

    const activeUser = api.getCurrentUser();
    if (activeUser) {
      const quizPassKey = `apex_quiz_passed_${activeUser.id}_${selectedCourse.title}`;
      const payload = {
        score,
        passed,
        answers: selectedAnswers,
        timestamp: new Date().toISOString()
      };
      localStorage.setItem(quizPassKey, JSON.stringify(payload));
      
      // Dispatch storage event to alert other listening components
      window.dispatchEvent(new Event('storage'));

      // Also submit attempt to server database for instructor reporting
      api.submitQuizAttempt({
        courseName: selectedCourse.title,
        quizTitle: `${selectedCourse.title} Comprehensive Assessment`,
        score,
        totalQuestions: questions.length,
        passingScore: 60,
        timeSpent: `${Math.floor(Math.random() * 5) + 6} mins`,
        answers: selectedAnswers
      }).catch((e) => {
        console.warn('Server quiz attempt log warning:', e);
      });

      // If passed, display secure notification if granted
      if (passed && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('Academic Certificate Issued!', {
            body: `Congratulations ${activeUser.name}! You scored ${score}/10 on the ${selectedCourse.title} quiz and earned your verified certificate!`,
            icon: '/favicon.ico'
          });
        } catch (e) {
          console.error("Quiz browser notification failed", e);
        }
      }
    }
  };

  // Reset Quiz for retake
  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setQuizScore(null);
    setQuizPassed(false);

    const activeUser = api.getCurrentUser();
    if (activeUser && selectedCourse) {
      const quizPassKey = `apex_quiz_passed_${activeUser.id}_${selectedCourse.title}`;
      localStorage.removeItem(quizPassKey);
      window.dispatchEvent(new Event('storage'));
    }
  };
  
  // Local storage based Course Q&A persist
  const [qaList, setQaList] = useState<{ [courseTitle: string]: QuestionAnswer[] }>({});

  // Default pre-populated Q&As
  const defaultQAs: { [courseTitle: string]: QuestionAnswer[] } = {
    "Fullstack Web Architectures & Workflows": [
      {
        id: "default-1",
        question: "What is the primary difference between Server-Side Rendering (SSR) and Static Site Generation (SSG)?",
        answer: "SSR compiles and returns the HTML layout dynamically on every incoming request. This is great for highly dynamic data. SSG compiles pages at build time, serving static HTML files from a CDN, which delivers incredible performance but requires rebuilding for data updates.",
        authorName: "Dr. Sarah Jenkins (Lead Instructor)",
        createdAt: "2 days ago"
      },
      {
        id: "default-2",
        question: "Why does Tailwind v4 use @import 'tailwindcss' instead of old directives?",
        answer: "Tailwind CSS v4 is re-architected on a completely native CSS compiler engine. It uses standard CSS @import rules, compiling modern CSS natively without relying on legacy PostCSS plugins, which makes builds significantly faster and cleaner.",
        authorName: "Dr. Sarah Jenkins (Lead Instructor)",
        createdAt: "1 day ago"
      }
    ],
    "UI/UX Design & Advanced JS": [
      {
        id: "default-3",
        question: "Why is typography pairing considered more critical than choosing colors in minimalist UI design?",
        answer: "Minimalist UI relies on hierarchy to direct user focus. Since text is the primary conveyor of information and layout structure, pairing a geometric display heading (like Space Grotesk) with a clean reading font (like Inter) defines the rhythm and aesthetic tone before any color is applied.",
        authorName: "Dr. Sarah Jenkins (Lead Instructor)",
        createdAt: "2 days ago"
      },
      {
        id: "default-4",
        question: "How does the event loop handle microtasks compared to standard macrotasks like setTimeout?",
        answer: "After every operation in the call stack, the microtask queue (e.g. Promises, MutationObservers) is drained completely before the event loop processes the next macrotask. This is why Promise resolutions execute before timeouts, even if the timeout is set to 0.",
        authorName: "Dr. Sarah Jenkins (Lead Instructor)",
        createdAt: "12 hours ago"
      }
    ]
  };

  // Load and merge custom Q&As on boot
  useEffect(() => {
    try {
      const saved = localStorage.getItem('skillup_course_qas');
      const parsedSaved = saved ? JSON.parse(saved) : {};
      
      // Merge with defaults
      const merged: { [courseTitle: string]: QuestionAnswer[] } = {};
      const allCourseNames = new Set([
        ...Object.keys(defaultQAs),
        ...Object.keys(parsedSaved)
      ]);

      allCourseNames.forEach(name => {
        const defaults = defaultQAs[name] || [];
        const custom = parsedSaved[name] || [];
        merged[name] = [...defaults, ...custom];
      });

      setQaList(merged);
    } catch (e) {
      setQaList(defaultQAs);
    }
  }, []);

  // Map and group lessons into courses
  const coursesMap: { [key: string]: Lesson[] } = {};
  lessons.forEach((lesson) => {
    const courseName = lesson.courseName || "General Studies";
    if (!coursesMap[courseName]) {
      coursesMap[courseName] = [];
    }
    coursesMap[courseName].push(lesson);
  });

  const courses: Course[] = Object.keys(coursesMap).map((courseName, idx) => {
    const courseLessons = coursesMap[courseName];
    const totalDurationMin = courseLessons.reduce((acc, curr) => {
      return acc + (parseInt(curr.duration) || 12);
    }, 0);

    const matchedTrack = tracks.find(t => t.name.toLowerCase() === courseName.toLowerCase());
    let description = matchedTrack?.description || "Unlock dynamic core syllabus modules and gain complete hands-on mastery of industrial standards.";
    if (!matchedTrack) {
      if (courseName === "Fullstack Web Architectures & Workflows") {
        description = "Master modern fullstack architectures, reactive layout boundaries, Tailwind CSS v4 workflows, and production delivery.";
      } else if (courseName === "UI/UX Design & Advanced JS") {
        description = "Deepen your expertise in geometric typography layouts, white-space density rules, and demystify standard event loop systems.";
      } else if (courseLessons.length > 0) {
        description = courseLessons[0].description;
      }
    }

    const firstThumbnail = courseLessons.find(l => l.thumbnailUrl)?.thumbnailUrl;
    const fallbackThumb = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=60";

    return {
      id: `course-${idx}`,
      title: courseName,
      description,
      lessons: courseLessons,
      thumbnailUrl: firstThumbnail || fallbackThumb,
      duration: `${totalDurationMin} mins`
    };
  });

  // Filters logic on Course list level
  const filteredCourses = courses.filter((course) => {
    const matchesSearch = 
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.description.toLowerCase().includes(search.toLowerCase()) ||
      course.lessons.some(l => l.title.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch;
  });

  // Calculate course completeness status
  const getCourseProgress = (course: Course) => {
    if (course.lessons.length === 0) return { total: 0, completed: 0, percentage: 0 };
    const courseLessonIds = course.lessons.map(l => l.id);
    const completed = progress.filter(p => courseLessonIds.includes(p.lessonId) && p.status === 'completed').length;
    const percentage = Math.round((completed / course.lessons.length) * 100);
    return {
      total: course.lessons.length,
      completed,
      percentage
    };
  };

  // Safe expert keyword answer matcher
  const generateSimulatedAnswer = (questionText: string, courseTitle: string): string => {
    const q = questionText.toLowerCase();
    
    if (courseTitle.includes("Fullstack")) {
      if (q.includes("tailwind") || q.includes("css") || q.includes("style")) {
        return "Tailwind CSS v4 is an excellent choice for fullstack styling. It uses an innovative Rust-based compiler engine. Remember to write classes directly into your markup (e.g. 'flex md:grid grid-cols-2 gap-4') and let the build tool compile exactly the CSS you use, keeping production weight minimal.";
      }
      if (q.includes("ssr") || q.includes("hydrate") || q.includes("render")) {
        return "Server-Side Rendering (SSR) delivers faster initial page loading times and optimized SEO indices. The server runs the React render cycle, outputs the static HTML structure, and the browser attaches Event Handlers dynamically in a process called hydration.";
      }
      if (q.includes("spa") || q.includes("vite")) {
        return "Single Page Applications (SPAs) load a single HTML shell and route layout views entirely client-side using JavaScript. Vite serves as a lightning-fast bundling tool that uses ES modules in development, yielding instantaneous reload cycles.";
      }
    } else if (courseTitle.includes("UI") || courseTitle.includes("JS")) {
      if (q.includes("font") || q.includes("typography") || q.includes("size")) {
        return "Always define comfortable reading line-heights (1.5x - 1.625x) and keep character counts between 45-75 per row. Bold high-contrast displays look crisp, but always balance them with neutral sans-serif body weights (like Inter) to sustain reader focus.";
      }
      if (q.includes("loop") || q.includes("async") || q.includes("await") || q.includes("promise")) {
        return "JavaScript is single-threaded. Standard synchronous tasks execute on the Call Stack immediately. Asynchronous operations return Promises, routing their handlers into the Microtask Queue, which executes fully before any Timers or Macrotasks are pulled.";
      }
      if (q.includes("minimal") || q.includes("space") || q.includes("padding")) {
        return "Minimalism relies on strong functional alignment. Use standardized padding systems (e.g., multiplier steps of 4px or 8px) to introduce spacing rhythms. Negative space guides human cognitive focus, letting primary UI cards shine.";
      }
    }
    
    return "That is an excellent technical inquiry! Based on academic guidelines, we highly recommend reviewing our detailed module documentation. Remember to trace the execution cycle, test variable limits in local environments, and verify cross-browser compatibility to resolve layout constraints.";
  };

  const handlePostQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !newQuestion.trim()) return;

    setSubmittingQA(true);
    const activeUser = api.getCurrentUser();
    const courseTitle = selectedCourse.title;

    setTimeout(() => {
      const studentQuestionText = newQuestion.trim();
      const expertAnswerText = generateSimulatedAnswer(studentQuestionText, courseTitle);

      const newQA: QuestionAnswer = {
        id: `custom-qa-${Date.now()}`,
        question: studentQuestionText,
        answer: expertAnswerText,
        authorName: activeUser?.name || 'Academic Scholar',
        createdAt: "Just now"
      };

      // Update State
      const currentList = qaList[courseTitle] || [];
      const updatedList = [newQA, ...currentList];
      const newQaState = {
        ...qaList,
        [courseTitle]: updatedList
      };
      setQaList(newQaState);

      // Persist ONLY custom QAs to local storage
      try {
        const saved = localStorage.getItem('skillup_course_qas');
        const parsedSaved = saved ? JSON.parse(saved) : {};
        const courseCustom = parsedSaved[courseTitle] || [];
        const newCourseCustom = [newQA, ...courseCustom];
        const toSave = {
          ...parsedSaved,
          [courseTitle]: newCourseCustom
        };
        localStorage.setItem('skillup_course_qas', JSON.stringify(toSave));
      } catch (err) {
        console.warn("Could not persist Q&A locally:", err);
      }

      setNewQuestion('');
      setSubmittingQA(false);
    }, 1000);
  };

  // Certificate Generator Canvas Drawer
  const generateCertificate = (format: 'png' | 'pdf', courseTitle: string) => {
    const activeUser = api.getCurrentUser();
    const studentName = activeUser?.name || "Professional Student";
    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient - Slate Charcoal matching App
    const grad = ctx.createLinearGradient(0, 0, 1200, 900);
    grad.addColorStop(0, '#09090b'); // zinc-950
    grad.addColorStop(1, '#18181b'); // zinc-900
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 900);

    // Primary elegant indigo borders
    ctx.strokeStyle = '#4f46e5'; // indigo-600
    ctx.lineWidth = 14;
    ctx.strokeRect(30, 30, 1140, 840);

    // Inner gold borders
    ctx.strokeStyle = '#eab308'; // gold
    ctx.lineWidth = 2;
    ctx.strokeRect(45, 45, 1110, 810);

    // Corner classic decorations
    const drawCorner = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(x, y, w, 6);
      ctx.fillRect(x, y, 6, h);
    };
    drawCorner(55, 55, 40, 40);
    drawCorner(1105, 55, -40, 40);
    drawCorner(55, 845, 40, -40);
    drawCorner(1105, 845, -40, -40);

    // Text Header elements
    ctx.fillStyle = '#a1a1aa'; // zinc-400
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SKILLUP HUB ACADEMY OF TECHNOLOGY', 600, 140);

    ctx.fillStyle = '#eab308'; // Gold
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('CERTIFICATE OF CURRICULUM ACHIEVEMENT', 600, 205);

    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    ctx.fillText('THIS HIGH HONOR IS PROUDLY CONFERRED UPON', 600, 290);

    // Student Name
    ctx.fillStyle = '#818cf8'; // indigo-400
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(studentName.toUpperCase(), 600, 360);

    // Divider line
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(380, 400);
    ctx.lineTo(820, 400);
    ctx.stroke();

    // Context statement
    ctx.fillStyle = '#e4e4e7';
    ctx.font = 'italic 18px sans-serif';
    ctx.fillText('for successfully concluding all structural requirements and projects for', 600, 450);

    // Course Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(courseTitle, 600, 505);

    // Verification ID and date
    const certId = `CERT-SK-${Math.floor(100000 + Math.random() * 900000)}`;
    ctx.fillStyle = '#71717a';
    ctx.font = '13px monospace';
    ctx.fillText(`DATE OF COMPLETION: ${dateStr.toUpperCase()}  |  VERIFICATION ID: ${certId}`, 600, 570);

    // Golden Badge/Seal
    ctx.fillStyle = 'rgba(234, 179, 8, 0.08)';
    ctx.beginPath();
    ctx.arc(600, 690, 55, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(600, 690, 50, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#eab308';
    ctx.font = '28px sans-serif';
    ctx.fillText('★', 600, 700);

    // Signature lines
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 1;

    // Left Signature
    ctx.beginPath();
    ctx.moveTo(250, 730);
    ctx.lineTo(450, 730);
    ctx.stroke();
    ctx.fillStyle = '#818cf8';
    ctx.font = 'italic 16px sans-serif';
    ctx.fillText('SkillUp Academic Board', 350, 720);
    ctx.fillStyle = '#52525b';
    ctx.font = '11px sans-serif';
    ctx.fillText('Authorized Registrar Signature', 350, 750);

    // Right Signature
    ctx.beginPath();
    ctx.moveTo(750, 730);
    ctx.lineTo(950, 730);
    ctx.stroke();
    ctx.fillStyle = '#818cf8';
    ctx.font = 'italic 16px sans-serif';
    ctx.fillText('Dr. Sarah Jenkins', 850, 720);
    ctx.fillStyle = '#52525b';
    ctx.font = '11px sans-serif';
    ctx.fillText('Lead Curriculum Instructor', 850, 750);

    if (format === 'png') {
      try {
        const link = document.createElement('a');
        link.download = `${courseTitle.replace(/\s+/g, '_')}_Certificate.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      } catch (e) {
        console.error("Failed to download PNG:", e);
      }
    } else {
      // PDF generation using jsPDF
      try {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'landscape',
          unit: 'px',
          format: [800, 600]
        });
        pdf.addImage(imgData, 'PNG', 0, 0, 800, 600);
        pdf.save(`${courseTitle.replace(/\s+/g, '_')}_Certificate.pdf`);
      } catch (e) {
        console.error("Failed to generate PDF via jsPDF:", e);
      }
    }
  };

  // Return to Course list on Back button
  if (selectedCourse) {
    const courseStats = getCourseProgress(selectedCourse);
    const activeCourseQAs = qaList[selectedCourse.title] || [];

    return (
      <div className="space-y-6" id="course-details-workspace">
        {/* Back navigation header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            onClick={() => setSelectedCourse(null)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer group"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Course Catalog</span>
          </button>

          {(courseStats.percentage === 100 || quizPassed) && (
            <div className="inline-flex items-center gap-2 text-xs text-yellow-500 font-semibold px-3 py-1 rounded-xl bg-yellow-500/10 border border-yellow-500/25">
              <Award className="h-4 w-4 animate-pulse" />
              <span>{quizPassed ? "Quiz Passed & Certified!" : "Course Fully Completed!"}</span>
            </div>
          )}
        </div>

        {/* Course Header Banner */}
        <div className="p-6 md:p-8 rounded-2xl bg-zinc-900 border border-zinc-800 relative overflow-hidden space-y-4">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-purple-500/5 pointer-events-none" />
          <div className="max-w-3xl space-y-2 z-10 relative">
            <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-widest bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-full">
              Full Syllabus Track
            </span>
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">{selectedCourse.title}</h1>
            <p className="text-xs text-zinc-400 leading-relaxed">{selectedCourse.description}</p>
          </div>

          <div className="pt-4 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-4 z-10 relative">
            <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-zinc-500" />
                <span>{selectedCourse.lessons.length} Learning Modules</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-zinc-500" />
                <span>{selectedCourse.duration} Track Time</span>
              </div>
            </div>

            {/* Course progress block */}
            <div className="flex items-center gap-3">
              <div className="flex flex-col text-right">
                <span className="text-[10px] text-zinc-500 font-semibold">Progress</span>
                <span className="text-xs font-semibold text-zinc-200">{courseStats.completed} of {courseStats.total} modules ({courseStats.percentage}%)</span>
              </div>
              <div className="w-24 h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800/50">
                <div 
                  className="h-full bg-indigo-500 rounded-full transition-all duration-300" 
                  style={{ width: `${courseStats.percentage}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Workspace core split: Modules list and Q&A Board */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left panel: Lessons list (8 columns) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-zinc-200">Syllabus Lectures & Readings</h2>
                <p className="text-[10px] text-zinc-500 mt-0.5">Work through the structured curriculum in sequence</p>
              </div>

              <div className="space-y-3">
                {selectedCourse.lessons.length === 0 ? (
                  <div className="p-8 text-center text-zinc-500 border border-zinc-800 border-dashed rounded-xl">
                    <p className="text-xs">No learning modules assigned to this track yet.</p>
                  </div>
                ) : (
                  selectedCourse.lessons.map((lesson, idx) => {
                    const prog = progress.find(p => p.lessonId === lesson.id);
                    const status = prog ? prog.status : 'unstarted';

                    return (
                      <div
                        key={lesson.id}
                        onClick={() => onSelectLesson(lesson)}
                        className="p-4 rounded-xl bg-zinc-950 border border-zinc-850 hover:border-zinc-700 transition-all flex items-center justify-between cursor-pointer group"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          {/* Module index bubble */}
                          <div className="h-7 w-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs text-zinc-400 font-mono shrink-0">
                            {idx + 1}
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-xs font-semibold text-zinc-200 group-hover:text-indigo-400 transition-colors line-clamp-1">{lesson.title}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider ${
                                lesson.type === 'video' ? 'text-red-400' : 'text-blue-400'
                              }`}>
                                {lesson.type === 'video' ? <Video className="h-2.5 w-2.5" /> : <FileText className="h-2.5 w-2.5" />}
                                <span>{lesson.type}</span>
                              </span>
                              <span className="text-[9px] text-zinc-500">•</span>
                              <span className="text-[9px] text-zinc-500 font-mono flex items-center gap-0.5">
                                <Clock className="h-2.5 w-2.5" />
                                <span>{lesson.duration}</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Complete badge status right */}
                        <div className="flex items-center gap-3 shrink-0">
                          <span className={`text-[9px] font-semibold uppercase tracking-wider ${
                            status === 'completed' 
                              ? 'text-indigo-400' 
                              : status === 'started' 
                                ? 'text-yellow-400' 
                                : 'text-zinc-600'
                          }`}>
                            {status === 'unstarted' ? 'Not started' : status === 'started' ? 'started' : 'completed'}
                          </span>
                          <div className={`h-6 w-6 rounded-full flex items-center justify-center ${
                            status === 'completed'
                              ? 'bg-indigo-600/10 border border-indigo-500/20 text-indigo-400'
                              : status === 'started'
                                ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400'
                                : 'bg-zinc-900 border border-zinc-800 text-zinc-700'
                          }`}>
                            {status === 'completed' ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Play className="h-2.5 w-2.5 fill-transparent" />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Certificate Generation Block (Active on 100% or Quiz Passed) */}
            {(courseStats.percentage === 100 || quizPassed) && (
              <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-950/40 to-zinc-900 border border-indigo-500/30 space-y-4" id="congrats-certificate-panel">
                <div className="flex items-center gap-2.5">
                  <div className="h-10 w-10 rounded-xl bg-yellow-500/10 flex items-center justify-center text-yellow-500">
                    <Award className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">Download Course Certificate</h2>
                    <p className="text-[10px] text-zinc-400 mt-0.5">Your accomplishment is certified. Download in your preferred print format.</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-850 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-center sm:text-left">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">Academic Credential</span>
                    <p className="text-xs font-semibold text-zinc-200 mt-0.5">{selectedCourse.title} Certificate</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => generateCertificate('png', selectedCourse.title)}
                      className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download PNG</span>
                    </button>
                    <button
                      onClick={() => generateCertificate('pdf', selectedCourse.title)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/10"
                    >
                      <Award className="h-3.5 w-3.5" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right panel: Course-Wide Q&A Forum & Academic Quiz (5 columns) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4 flex flex-col h-full max-h-[680px]">
              {/* Tab headers */}
              <div className="flex border-b border-zinc-800 pb-2">
                <button
                  onClick={() => setActiveTab('qa')}
                  className={`flex-1 pb-2 text-xs font-semibold text-center border-b-2 transition-all cursor-pointer ${
                    activeTab === 'qa' 
                      ? 'border-indigo-500 text-white font-bold' 
                      : 'border-transparent text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Q&A Discussion</span>
                  </div>
                </button>
                {QUIZZES[selectedCourse.title] && (
                  <button
                    onClick={() => setActiveTab('quiz')}
                    className={`flex-1 pb-2 text-xs font-semibold text-center border-b-2 transition-all cursor-pointer ${
                      activeTab === 'quiz' 
                        ? 'border-indigo-500 text-white font-bold' 
                        : 'border-transparent text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <Award className="h-3.5 w-3.5" />
                      <span>Academic Quiz</span>
                      {quizPassed && (
                        <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
                      )}
                    </div>
                  </button>
                )}
              </div>

              {activeTab === 'qa' ? (
                <>
                  <div>
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-indigo-400" />
                      <h2 className="text-sm font-semibold text-zinc-200">Course Q&A Discussion</h2>
                    </div>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Ask questions and receive immediate detailed feedback from our academic tutors.</p>
                  </div>

                  {/* Ask Question Form */}
                  <form onSubmit={handlePostQuestion} className="flex gap-2 shrink-0">
                    <input
                      type="text"
                      required
                      placeholder="Ask a technical course question..."
                      className="flex-1 bg-zinc-950 border border-zinc-850 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors placeholder-zinc-500 font-sans"
                      value={newQuestion}
                      onChange={(e) => setNewQuestion(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={submittingQA || !newQuestion.trim()}
                      className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50 flex items-center justify-center min-w-[36px]"
                    >
                      {submittingQA ? (
                        <span className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </form>

                  {/* Scrollable Q&A Thread */}
                  <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 max-h-[460px]">
                    {activeCourseQAs.length === 0 ? (
                      <div className="p-8 text-center text-zinc-500">
                        <p className="text-xs">No posted questions yet. Be the first to start the conversation!</p>
                      </div>
                    ) : (
                      activeCourseQAs.map((qa) => (
                        <div 
                          key={qa.id} 
                          className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-850 space-y-2.5 transition-all hover:bg-zinc-950"
                        >
                          {/* Student question */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">Question by {qa.authorName}</span>
                              <span className="text-[9px] text-zinc-600 font-mono">{qa.createdAt}</span>
                            </div>
                            <p className="text-xs font-semibold text-zinc-200 leading-relaxed">
                              {qa.question}
                            </p>
                          </div>

                          {/* Instructor/AI Answer */}
                          <div className="p-2.5 rounded-lg bg-indigo-950/15 border border-indigo-950/40 space-y-1">
                            <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1">
                              <Sparkles className="h-2.5 w-2.5" />
                              <span>Academic Instructor Answer</span>
                            </span>
                            <p className="text-[11px] text-zinc-300 leading-relaxed">
                              {qa.answer}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                /* QUIZ TAB */
                <div className="flex-1 flex flex-col min-h-0">
                  {quizSubmitted ? (
                    /* QUIZ RESULT VIEW */
                    <div className="space-y-4 flex-1 overflow-y-auto pr-1">
                      {quizPassed ? (
                        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/25 text-center space-y-2.5">
                          <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center mx-auto text-green-500">
                            <Award className="h-7 w-7" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-green-400">Academic Quiz Passed!</h3>
                            <p className="text-xs text-green-300 mt-1">Score: <strong className="text-white font-mono">{quizScore} / 10</strong> ({((quizScore || 0) * 10)}%)</p>
                            <p className="text-[10px] text-zinc-400 mt-1">Outstanding! Your course certificate of qualification has been issued.</p>
                          </div>
                          
                          <div className="pt-2 border-t border-zinc-800 flex justify-center gap-2">
                            <button
                              onClick={() => generateCertificate('pdf', selectedCourse.title)}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Download className="h-3 w-3" />
                              <span>Get PDF</span>
                            </button>
                            <button
                              onClick={() => generateCertificate('png', selectedCourse.title)}
                              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Download className="h-3 w-3" />
                              <span>Get PNG</span>
                            </button>
                            <button
                              onClick={handleResetQuiz}
                              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 text-zinc-400 text-xs font-semibold cursor-pointer transition-colors"
                            >
                              Retake
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-center space-y-2.5">
                          <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto text-red-500">
                            <AlertCircle className="h-7 w-7" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-red-400">Passing Score Not Achieved</h3>
                            <p className="text-xs text-red-300 mt-1">Score: <strong className="text-white font-mono">{quizScore} / 10</strong> ({((quizScore || 0) * 10)}%)</p>
                            <p className="text-[10px] text-zinc-400 mt-1">You need at least 6/10 correct answers (above 50%) to pass and receive a certificate.</p>
                          </div>
                          <div className="pt-2 border-t border-zinc-800 flex justify-center gap-2">
                            <button
                              onClick={handleResetQuiz}
                              className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer transition-colors"
                            >
                              Try Again
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Display graded questions feedback */}
                      <div className="space-y-3 pt-2">
                        <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Question Feedback Review</h4>
                        {QUIZZES[selectedCourse.title]?.map((q, idx) => {
                          const isCorrect = selectedAnswers[q.id] === q.correctIndex;
                          return (
                            <div key={q.id} className="p-3 rounded-lg bg-zinc-950 border border-zinc-850 space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs font-semibold text-zinc-200">
                                  {idx + 1}. {q.question}
                                </span>
                                {isCorrect ? (
                                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0 mt-0.5" />
                                ) : (
                                  <X className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />
                                )}
                              </div>
                              <p className="text-[11px] text-zinc-400">
                                Your choice: <span className={isCorrect ? "text-green-400 font-medium" : "text-red-400"}>
                                  {q.options[selectedAnswers[q.id]] || "Unanswered"}
                                </span>
                              </p>
                              {!isCorrect && (
                                <p className="text-[10px] text-green-400/90 italic">
                                  Correct answer: {q.options[q.correctIndex]}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* UNGRADED/ACTIVE QUIZ QUESTIONS LIST */
                    <div className="flex-1 flex flex-col min-h-0">
                      <div className="flex-1 overflow-y-auto pr-1 space-y-4 max-h-[440px]">
                        <div className="p-3 bg-indigo-950/10 border border-indigo-950/30 rounded-xl space-y-1">
                          <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1">
                            <Sparkles className="h-2.5 w-2.5 animate-pulse" />
                            <span>Verified Certificate Exam</span>
                          </span>
                          <p className="text-[10px] text-zinc-400 leading-relaxed">
                            Answer 10 academic multiple choice questions. Pass with &gt; 50% score (6/10) to instantly secure your official credential.
                          </p>
                        </div>

                        {QUIZZES[selectedCourse.title]?.map((q, qIndex) => (
                          <div key={q.id} className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-850 space-y-2.5">
                            <div className="text-xs font-bold text-zinc-100">
                              {qIndex + 1}. {q.question}
                            </div>
                            <div className="space-y-1.5">
                              {q.options.map((opt, optIndex) => {
                                const isSelected = selectedAnswers[q.id] === optIndex;
                                return (
                                  <button
                                    key={optIndex}
                                    onClick={() => setSelectedAnswers(prev => ({ ...prev, [q.id]: optIndex }))}
                                    className={`w-full text-left p-2.5 rounded-lg text-[11px] border transition-all cursor-pointer ${
                                      isSelected
                                        ? "bg-indigo-600/10 border-indigo-500 text-indigo-200 font-semibold shadow-inner"
                                        : "bg-zinc-900/30 border-zinc-850 text-zinc-400 hover:border-zinc-800 hover:bg-zinc-900/50"
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 text-[8px] font-bold ${
                                        isSelected ? "border-indigo-500 bg-indigo-500 text-white" : "border-zinc-700 text-zinc-500"
                                      }`}>
                                        {String.fromCharCode(65 + optIndex)}
                                      </div>
                                      <span>{opt}</span>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Submit bar */}
                      <div className="pt-3 border-t border-zinc-800 mt-3 flex items-center justify-between gap-4">
                        <span className="text-[10px] text-zinc-500">
                          {Object.keys(selectedAnswers).length} of 10 answered
                        </span>
                        <button
                          onClick={handleSubmitQuiz}
                          disabled={Object.keys(selectedAnswers).length < 10}
                          className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white text-xs font-bold shadow-lg shadow-indigo-600/10 transition-all cursor-pointer"
                        >
                          Submit Quiz for Grading
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="lessons-list-root">
      {/* Control panel search bar */}
      <div className="p-4 md:p-5 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4" id="lessons-filter-panel">
        <div>
          <h2 className="text-sm font-semibold text-zinc-200 font-sans">Active Course Syllabus Tracks</h2>
          <p className="text-[10px] text-zinc-500 mt-0.5 font-sans">Select a specialized course to view modules, discuss topics, and earn certification.</p>
        </div>

        {/* Course search bar input */}
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
            <Search className="h-4 w-4" />
          </span>
          <input
            id="lesson-search-input"
            type="text"
            placeholder="Search courses, modules, topics..."
            className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl py-2 pl-9 pr-4 text-xs text-zinc-200 transition-colors placeholder-zinc-500 font-sans"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Grid of Courses Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="courses-card-grid">
        {filteredCourses.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-2xl bg-zinc-900 border border-zinc-800 border-dashed text-zinc-500">
            <HelpCircle className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
            <p className="text-xs font-semibold font-sans">No courses match your query</p>
            <p className="text-[10px] text-zinc-600 mt-1 font-sans">Try editing your search query or check with your administration</p>
          </div>
        ) : (
          filteredCourses.map((course) => {
            const courseStats = getCourseProgress(course);
            const activeUser = api.getCurrentUser();
            const quizPassKey = activeUser ? `apex_quiz_passed_${activeUser.id}_${course.title}` : '';
            const savedQuiz = quizPassKey ? localStorage.getItem(quizPassKey) : null;
            const hasPassedQuiz = savedQuiz ? JSON.parse(savedQuiz).passed : false;
            const isCertified = courseStats.percentage === 100 || hasPassedQuiz;
            const videoCount = course.lessons.filter(l => l.type === 'video').length;
            const articleCount = course.lessons.filter(l => l.type === 'article').length;
            const isPreviewOpen = hoveredPreviewCourseId === course.id;

            return (
              <motion.div 
                layout
                key={course.id}
                id={`course-card-${course.id}`}
                className="group relative flex flex-col justify-between bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all duration-200 rounded-2xl overflow-hidden shadow-md"
              >
                <div>
                  {/* Card Thumbnail */}
                  <div className="relative h-48 w-full bg-zinc-950 overflow-hidden border-b border-zinc-800">
                    <img 
                      src={course.thumbnailUrl} 
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent pointer-events-none" />

                    {/* Metadata Badges top left */}
                    <div className="absolute top-3 left-3 flex gap-2 z-10">
                      <span className="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-md">
                        <BookOpen className="h-2.5 w-2.5" />
                        <span>Syllabus Track</span>
                      </span>

                      <span className="px-2 py-0.8 rounded-full bg-zinc-900/85 text-[9px] text-zinc-300 font-mono flex items-center gap-1 border border-zinc-700/30">
                        <Clock className="h-2.5 w-2.5 text-zinc-400" />
                        <span>{course.duration}</span>
                      </span>
                    </div>

                    {/* Top right: Certified Badge & Quick Preview Trigger */}
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                      {isCertified && (
                        <div className="h-6 px-2 rounded-lg bg-yellow-500 flex items-center justify-center gap-1 shadow-lg border border-yellow-400/20 text-zinc-950 animate-pulse">
                          <Award className="h-3.5 w-3.5 text-zinc-950" />
                          <span className="text-[9px] font-bold uppercase tracking-wider">Certified</span>
                        </div>
                      )}

                      {/* Quick Preview Hover Trigger */}
                      <button
                        type="button"
                        id={`quick-preview-btn-${course.id}`}
                        onMouseEnter={() => setHoveredPreviewCourseId(course.id)}
                        onMouseLeave={() => setHoveredPreviewCourseId(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setHoveredPreviewCourseId(isPreviewOpen ? null : course.id);
                        }}
                        className="h-6 px-2.5 rounded-lg bg-zinc-950/85 hover:bg-zinc-900 text-zinc-300 hover:text-white text-[9px] font-semibold flex items-center gap-1.5 border border-zinc-700/60 backdrop-blur-md transition-all shadow-md cursor-pointer group/btn"
                        title="Hover for Quick Preview summary"
                      >
                        <Eye className="h-3 w-3 text-indigo-400 group-hover/btn:scale-110 transition-transform" />
                        <span>Quick Preview</span>
                      </button>
                    </div>

                    {/* Quick Preview Floating Summary Tooltip */}
                    <AnimatePresence>
                      {isPreviewOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.98 }}
                          transition={{ duration: 0.16, ease: 'easeOut' }}
                          onMouseEnter={() => setHoveredPreviewCourseId(course.id)}
                          onMouseLeave={() => setHoveredPreviewCourseId(null)}
                          className="absolute inset-x-2.5 top-2.5 z-30 p-4 rounded-2xl bg-zinc-950/98 backdrop-blur-xl border border-indigo-500/40 shadow-2xl space-y-3 text-left"
                          id={`quick-preview-tooltip-${course.id}`}
                        >
                          {/* Tooltip Header */}
                          <div className="flex items-start justify-between gap-2 border-b border-zinc-800/80 pb-2">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  <span>Quick Preview Summary</span>
                                </span>
                                <span className="text-[10px] text-zinc-400 font-mono">
                                  {course.duration}
                                </span>
                              </div>
                              <h4 className="text-xs font-bold text-zinc-100 line-clamp-1 mt-1">
                                {course.title}
                              </h4>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHoveredPreviewCourseId(null);
                              }}
                              className="p-1 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
                              title="Close Preview"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* Description Snippet */}
                          <p className="text-[11px] text-zinc-300 leading-relaxed line-clamp-2">
                            {course.description}
                          </p>

                          {/* Breakdown Badges */}
                          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-medium">
                            <div className="p-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 flex items-center gap-1.5 text-zinc-300">
                              <Video className="h-3 w-3 text-red-400 shrink-0" />
                              <span className="truncate">{videoCount} {videoCount === 1 ? 'Video' : 'Videos'}</span>
                            </div>

                            <div className="p-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 flex items-center gap-1.5 text-zinc-300">
                              <FileText className="h-3 w-3 text-blue-400 shrink-0" />
                              <span className="truncate">{articleCount} {articleCount === 1 ? 'Reading' : 'Readings'}</span>
                            </div>

                            <div className="p-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 flex items-center gap-1.5 text-zinc-300">
                              <GraduationCap className="h-3 w-3 text-indigo-400 shrink-0" />
                              <span className="truncate">Cert Exam</span>
                            </div>
                          </div>

                          {/* Curriculum Snapshot */}
                          <div className="space-y-1.5 pt-0.5">
                            <span className="text-[9px] uppercase tracking-wider font-semibold text-zinc-500 block">
                              Curriculum Snapshot ({course.lessons.length} Modules):
                            </span>
                            
                            <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                              {course.lessons.slice(0, 3).map((lesson, idx) => {
                                const isCompleted = progress.some(p => p.lessonId === lesson.id && p.status === 'completed');
                                return (
                                  <div
                                    key={lesson.id}
                                    className="flex items-center justify-between p-1.5 rounded-md bg-zinc-900/50 border border-zinc-850 text-[10px]"
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0 pr-2">
                                      {lesson.type === 'video' ? (
                                        <Video className="h-3 w-3 text-red-400 shrink-0" />
                                      ) : (
                                        <FileText className="h-3 w-3 text-blue-400 shrink-0" />
                                      )}
                                      <span className="text-zinc-200 truncate font-medium">{idx + 1}. {lesson.title}</span>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <span className="text-[9px] text-zinc-500 font-mono">{lesson.duration}</span>
                                      {isCompleted && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
                                    </div>
                                  </div>
                                );
                              })}

                              {course.lessons.length > 3 && (
                                <p className="text-[9px] text-indigo-400 text-center pt-0.5 font-medium">
                                  +{course.lessons.length - 3} more modules in this course track
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Progress & CTA Footer */}
                          <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                            <div className="text-[10px] text-zinc-400">
                              <span>Progress: </span>
                              <span className="font-semibold text-zinc-200">{courseStats.completed}/{courseStats.total} ({courseStats.percentage}%)</span>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHoveredPreviewCourseId(null);
                                setSelectedCourse(course);
                              }}
                              className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold flex items-center gap-1 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                            >
                              <span>Open Track</span>
                              <ChevronRight className="h-3 w-3" />
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Card Information */}
                  <div className="p-5 space-y-2.5">
                    <span className="text-[9px] uppercase font-semibold text-zinc-500 tracking-wider">
                      {course.lessons.length} MODULES IN THIS COURSE
                    </span>
                    <h3 className="text-sm md:text-base font-semibold tracking-tight text-white group-hover:text-indigo-400 transition-colors line-clamp-1">{course.title}</h3>
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">{course.description}</p>
                  </div>
                </div>

                {/* Progress bar and Action button footer */}
                <div className="px-5 pb-5 pt-3.5 border-t border-zinc-850 bg-zinc-950/20 flex flex-col space-y-3">
                  {/* Small progress meter */}
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-zinc-500">Track Progress:</span>
                    <span className="font-semibold text-zinc-300">
                      {courseStats.completed}/{courseStats.total} completed ({courseStats.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-indigo-500 rounded-full transition-all" 
                      style={{ width: `${courseStats.percentage}%` }}
                    />
                  </div>

                  {/* Actions Row */}
                  <div className="flex items-center justify-between pt-1 gap-2">
                    {isCertified ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => generateCertificate('pdf', course.title)}
                          className="px-2.5 py-1.5 rounded-lg border border-yellow-500/30 bg-yellow-500/10 hover:bg-yellow-500 hover:text-zinc-950 text-yellow-500 text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                          title="Get PDF Credential"
                        >
                          <Download className="h-3 w-3" />
                          <span>PDF Certificate</span>
                        </button>
                      </div>
                    ) : (
                      <div className="text-[10px] text-zinc-500 italic">
                        {courseStats.completed > 0 ? "In Progress" : "Not Started"}
                      </div>
                    )}

                    <button
                      onClick={() => setSelectedCourse(course)}
                      className="flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/10 cursor-pointer transition-all"
                    >
                      <span>Explore Course</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
