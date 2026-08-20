import React, { useState, useEffect } from 'react';
import { Lesson, UserProgress } from '../types';
import { api } from '../lib/api';
import { 
  ArrowLeft, 
  Video, 
  FileText, 
  Clock, 
  CheckCircle, 
  CheckCircle2, 
  HelpCircle, 
  MessageSquare, 
  Send, 
  User,
  Heart,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { motion } from 'motion/react';

interface LessonViewProps {
  lesson: Lesson;
  progress: UserProgress[];
  allLessons?: Lesson[];
  onSelectLesson?: (lesson: Lesson) => void;
  onBack: () => void;
  onProgressUpdated: () => void;
}

interface Comment {
  id: string;
  userName: string;
  content: string;
  createdAt: string;
  likes: number;
}

export default function LessonView({ 
  lesson, 
  progress, 
  allLessons = [], 
  onSelectLesson, 
  onBack, 
  onProgressUpdated 
}: LessonViewProps) {
  const prog = progress.find(p => p.lessonId === lesson.id);
  const isCompleted = prog?.status === 'completed';
  const isStarted = prog?.status === 'started';

  // Find next lesson in the same course
  const currentCourseName = lesson.courseName || "General Studies";
  const courseLessons = allLessons.filter(l => (l.courseName || "General Studies") === currentCourseName);
  const currentIdx = courseLessons.findIndex(l => l.id === lesson.id);
  const nextLesson = currentIdx !== -1 && currentIdx < courseLessons.length - 1 ? courseLessons[currentIdx + 1] : null;

  const [loading, setLoading] = useState(false);
  const [loved, setLoved] = useState(false);
  
  // Interactive discussion states
  const [comments, setComments] = useState<Comment[]>([
    {
      id: 'c-1',
      userName: 'Alex Rivera',
      content: 'This was incredibly thorough! The grid layout explanation is by far the cleanest guide I have read on Tailwind v4.',
      createdAt: '3 hours ago',
      likes: 4
    },
    {
      id: 'c-2',
      userName: 'Professor Jenkins',
      content: 'Keep up the good work! If you have any questions on grid gap boundaries, ask away below.',
      createdAt: '1 hour ago',
      likes: 1
    }
  ]);
  const [newComment, setNewComment] = useState('');

  // Lesson Q&A states
  const [lessonQuestion, setLessonQuestion] = useState('');
  const [lessonQAs, setLessonQAs] = useState<any[]>([]);
  const [submittingLessonQA, setSubmittingLessonQA] = useState(false);

  // Load lesson-specific Q&As
  useEffect(() => {
    const defaultLessonQAs: { [key: string]: Array<{ id: string; question: string; answer: string; authorName: string; createdAt: string }> } = {
      "lesson-1": [
        {
          id: "def-l1-1",
          question: "Why does an SPA sometimes feel slower on initial page load?",
          answer: "An SPA requires downloading a single large JavaScript bundle containing the entire app shell and routing logic. Before this bundle is executed by the browser, the page is blank or showing a loader. Techniques like Code Splitting or SSR are used to resolve this.",
          authorName: "Dr. Sarah Jenkins (Lead Instructor)",
          createdAt: "2 days ago"
        }
      ],
      "lesson-2": [
        {
          id: "def-l2-1",
          question: "What is the difference between flex-basis and width?",
          answer: "In Flexbox, flex-basis establishes the initial size of a flex item along the main axis. If the direction is row, it controls width; if column, it controls height. Unlike standard width, it acts as a flexible guideline that respects flex-grow and flex-shrink properties.",
          authorName: "Dr. Sarah Jenkins (Lead Instructor)",
          createdAt: "2 days ago"
        }
      ],
      "lesson-3": [
        {
          id: "def-l3-1",
          question: "How do I choose the right scale of negative space?",
          answer: "Minimalist UI design typically utilizes an 8px grid scale (e.g., 8px, 16px, 24px, 32px, 48px, 64px, 96px). Keeping margin and padding steps locked to this scale establishes a consistent visual rhythm and natural proportional pacing throughout the interface.",
          authorName: "Dr. Sarah Jenkins (Lead Instructor)",
          createdAt: "2 days ago"
        }
      ],
      "lesson-4": [
        {
          id: "def-l4-1",
          question: "Why can synchronous code block the event loop even with setTimeout?",
          answer: "JavaScript has a single call stack. While setTimeout schedules callback handlers on the Macrotask Queue, those handlers cannot execute until the main synchronous call stack is completely empty. A heavy loop or process on the main stack blocks execution indefinitely.",
          authorName: "Dr. Sarah Jenkins (Lead Instructor)",
          createdAt: "2 days ago"
        }
      ]
    };

    try {
      const saved = localStorage.getItem('skillup_lesson_qas');
      const parsed = saved ? JSON.parse(saved) : {};
      
      const defaults = defaultLessonQAs[lesson.id] || [];
      const custom = parsed[lesson.id] || [];
      
      setLessonQAs([...defaults, ...custom]);
    } catch (e) {
      setLessonQAs(defaultLessonQAs[lesson.id] || []);
    }
  }, [lesson.id]);

  const handlePostLessonQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonQuestion.trim()) return;

    setSubmittingLessonQA(true);
    const activeUser = api.getCurrentUser();

    setTimeout(() => {
      const questionText = lessonQuestion.trim();
      let answerText = "Thank you for asking! In our curriculum, we emphasize tracing variable values and execution contexts. To optimize this behavior, review the primary documentation reference and test key limits in your console.";

      const q = questionText.toLowerCase();
      if (q.includes("render") || q.includes("ssr") || q.includes("web") || q.includes("spa")) {
        answerText = "Web architectural flows depend heavily on delivery choices. Single Page Apps (SPAs) run entirely on the browser client, whereas Server-Side Rendering (SSR) compiles pages dynamically on requests. We highly recommend reviewing our Fullstack Web course modules to see both layouts in action.";
      } else if (q.includes("tailwind") || q.includes("css") || q.includes("grid") || q.includes("flex")) {
        answerText = "Tailwind CSS utility alignment maps directly to standard CSS layouts. For columns and responsive visual rows, prefer CSS Grid (e.g. 'grid grid-cols-1 md:grid-cols-2') for two-dimensional boxes, and Flexbox for linear alignment.";
      } else if (q.includes("design") || q.includes("minimal") || q.includes("ui") || q.includes("font")) {
        answerText = "Polished design is about intentional negative space and typography scale. Always establish strong contrast ratios, use Inter for body text for comfortable legibility, and restrain color accents to actionable nodes.";
      } else if (q.includes("loop") || q.includes("async") || q.includes("javascript") || q.includes("event") || q.includes("promise")) {
        answerText = "JavaScript processes operations using a single thread. The Event Loop monitors the call stack and microtask queue. Asynchronous Promises run in high-priority microtasks, executing right after the active stack drains and before paint operations occur.";
      }

      const newQA = {
        id: `lesson-qa-${Date.now()}`,
        question: questionText,
        answer: answerText,
        authorName: activeUser?.name || 'Academic Scholar',
        createdAt: "Just now"
      };

      const updated = [newQA, ...lessonQAs];
      setLessonQAs(updated);

      try {
        const saved = localStorage.getItem('skillup_lesson_qas');
        const parsed = saved ? JSON.parse(saved) : {};
        const courseCustom = parsed[lesson.id] || [];
        parsed[lesson.id] = [newQA, ...courseCustom];
        localStorage.setItem('skillup_lesson_qas', JSON.stringify(parsed));
      } catch (err) {
        console.warn("Could not save lesson Q&A:", err);
      }

      setLessonQuestion('');
      setSubmittingLessonQA(false);
    }, 1000);
  };

  // Auto-mark as "started" when opening the lesson if not already logged
  useEffect(() => {
    if (!prog) {
      api.updateProgress(lesson.id, 'started')
        .then(() => onProgressUpdated())
        .catch(err => console.error("Error setting started progress status", err));
    }
  }, [lesson.id, prog]);

  const playSuccessSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.12, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(start);
        osc.stop(start + duration);
      };

      const now = ctx.currentTime;
      playTone(523.25, now, 0.15);      // C5
      playTone(659.25, now + 0.08, 0.15); // E5
      playTone(783.99, now + 0.16, 0.18); // G5
      playTone(1046.50, now + 0.24, 0.45); // C6
    } catch (e) {
      console.warn("Audio context not allowed or not supported:", e);
    }
  };

  const handleToggleComplete = async () => {
    setLoading(true);
    try {
      const nextStatus = isCompleted ? 'started' : 'completed';
      await api.updateProgress(lesson.id, nextStatus);
      onProgressUpdated();
      if (nextStatus === 'completed') {
        playSuccessSound();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update study milestone');
    } finally {
      setLoading(false);
    }
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const activeUser = api.getCurrentUser();
    const comment: Comment = {
      id: `comment-${Date.now()}`,
      userName: activeUser?.name || 'Anonymous Learner',
      content: newComment.trim(),
      createdAt: 'Just now',
      likes: 0
    };

    setComments([...comments, comment]);
    setNewComment('');
  };

  const handleLikeComment = (commentId: string) => {
    setComments(comments.map(c => c.id === commentId ? { ...c, likes: c.likes + 1 } : c));
  };

  // Custom visual Markdown renderer for e-learning articles
  const renderArticleContent = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      
      if (trimmed.startsWith('# ')) {
        return (
          <h1 key={idx} className="text-xl md:text-2xl font-bold tracking-tight text-white mt-6 mb-3 border-b border-zinc-850 pb-2.5">
            {trimmed.slice(2)}
          </h1>
        );
      }
      
      if (trimmed.startsWith('## ')) {
        return (
          <h2 key={idx} className="text-base md:text-lg font-semibold text-indigo-400 mt-5 mb-2.5">
            {trimmed.slice(3)}
          </h2>
        );
      }

      if (trimmed.startsWith('### ')) {
        return (
          <h3 key={idx} className="text-sm font-semibold text-zinc-100 mt-4 mb-2">
            {trimmed.slice(4)}
          </h3>
        );
      }

      if (trimmed.startsWith('- ')) {
        return (
          <li key={idx} className="list-disc list-inside ml-4 text-zinc-300 text-xs md:text-sm my-1.5 leading-relaxed">
            {trimmed.slice(2)}
          </li>
        );
      }

      if (trimmed === '') {
        return <div key={idx} className="h-2" />;
      }

      // Format bold markdown highlights inline
      const parts = trimmed.split(/(\*\*.*?\*\*)/g);
      const renderedParagraph = parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={pIdx} className="font-semibold text-indigo-400">{part.slice(2, -2)}</strong>;
        }
        // Inline code highlights
        const codeParts = part.split(/(`.*?`)/g);
        return codeParts.map((subPart, sIdx) => {
          if (subPart.startsWith('`') && subPart.endsWith('`')) {
            return <code key={sIdx} className="bg-zinc-950 border border-zinc-850 text-zinc-300 px-1.5 py-0.5 rounded font-mono text-xs">{subPart.slice(1, -1)}</code>;
          }
          return subPart;
        });
      });

      return (
        <p key={idx} className="text-zinc-300 text-xs md:text-sm leading-relaxed mb-3">
          {renderedParagraph}
        </p>
      );
    });
  };

  return (
    <div className="space-y-6" id="lesson-view-root">
      {/* Back to navigation bar */}
      <div className="flex items-center justify-between" id="lesson-view-header">
        <button
          id="btn-back-to-lessons"
          onClick={onBack}
          className="flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer group"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to syllabus</span>
        </button>

        <div className="flex items-center gap-2">
          {/* Heart feedback trigger */}
          <button 
            onClick={() => setLoved(!loved)}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              loved 
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-400' 
                : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-rose-400 hover:bg-zinc-800'
            }`}
            title="Favorite Lesson"
          >
            <Heart className={`h-4 w-4 ${loved ? 'fill-rose-500' : ''}`} />
          </button>

          <span className="text-xs font-mono bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-xl text-zinc-400">
            {lesson.duration} Estimated Length
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Video Player block */}
          {lesson.type === 'video' ? (
            <div className="rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-850 aspect-video relative" id="lesson-media-player">
              {lesson.content.includes('youtube.com/embed') ? (
                <iframe
                  id="lesson-youtube-frame"
                  className="w-full h-full"
                  src={lesson.content}
                  title={lesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                ></iframe>
              ) : (
                // Clean visually rich fallback player
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <div className="h-16 w-16 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                    <Video className="h-8 w-8 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-200">Video Lesson Interface</h3>
                    <p className="text-[11px] text-zinc-500 max-w-sm mt-1">
                      Direct streaming links open in safety modes. Embed content: <span className="font-mono text-zinc-400 break-all text-[10px]">{lesson.content}</span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // Article canvas layout
            <div className="p-6 md:p-8 rounded-2xl bg-zinc-900 border border-zinc-850" id="lesson-article-container">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="h-4 w-4 text-blue-400" />
                <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">Article Module</span>
              </div>
              <div className="prose prose-invert max-w-none">
                {renderArticleContent(lesson.content)}
              </div>
            </div>
          )}

          {/* Lesson Metadata details and Progress Trigger */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4" id="lesson-completion-panel">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-semibold uppercase ${
                    lesson.type === 'video' ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'
                  }`}>
                    {lesson.type}
                  </span>
                  <span className="text-[10px] text-zinc-500">Duration: {lesson.duration}</span>
                </div>
                <h2 className="text-sm md:text-base font-semibold text-white tracking-tight">{lesson.title}</h2>
                <p className="text-[11px] text-zinc-400">{lesson.description}</p>
                <p className="text-[10px] text-zinc-500">Published by {lesson.authorName}</p>
              </div>

              {/* Complete lesson interaction and Next Lesson */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  id="btn-toggle-completion"
                  disabled={loading}
                  onClick={handleToggleComplete}
                  className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs transition-all cursor-pointer disabled:opacity-50 ${
                    isCompleted
                      ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/15'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/10'
                  }`}
                >
                  {loading ? (
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : isCompleted ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-indigo-400 font-bold" />
                      <span>Completed! Click to redo</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4" />
                      <span>Complete E-Learning Milestone</span>
                    </>
                  )}
                </button>

                {nextLesson && (
                  <button
                    id="btn-next-lesson"
                    onClick={() => onSelectLesson?.(nextLesson)}
                    className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl font-semibold text-xs bg-zinc-800 hover:bg-zinc-700/80 border border-zinc-700 text-zinc-100 hover:text-white transition-all cursor-pointer shadow-sm"
                  >
                    <span>Next Lesson</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Lesson-Specific Technical Q&A Board */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4" id="lesson-qa-panel">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                <h3 className="text-xs md:text-sm font-semibold text-zinc-200">Lesson Academic Q&A</h3>
              </div>
              <p className="text-[10px] text-zinc-500 mt-0.5">Submit technical queries regarding these module concepts. Instructors or our tutoring system will respond immediately.</p>
            </div>

            <form onSubmit={handlePostLessonQuestion} className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Ask a technical query about this lesson..."
                className="flex-1 bg-zinc-950 border border-zinc-850 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 transition-colors placeholder-zinc-500 font-sans"
                value={lessonQuestion}
                onChange={(e) => setLessonQuestion(e.target.value)}
              />
              <button
                type="submit"
                disabled={submittingLessonQA || !lessonQuestion.trim()}
                className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50 flex items-center justify-center min-w-[36px]"
              >
                {submittingLessonQA ? (
                  <span className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>

            <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
              {lessonQAs.length === 0 ? (
                <div className="p-6 text-center text-zinc-500">
                  <p className="text-xs font-semibold">No questions asked about this lesson yet.</p>
                </div>
              ) : (
                lessonQAs.map((qa) => (
                  <div key={qa.id} className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-850 space-y-2.5 transition-colors">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">Question by {qa.authorName}</span>
                        <span className="text-[9px] text-zinc-600 font-mono">{qa.createdAt}</span>
                      </div>
                      <p className="text-xs font-semibold text-zinc-200 mt-0.5">{qa.question}</p>
                    </div>

                    <div className="p-2.5 rounded-lg bg-indigo-950/15 border border-indigo-950/40 space-y-1">
                      <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1">
                        <Sparkles className="h-2.5 w-2.5" />
                        <span>Academic Expert Response</span>
                      </span>
                      <p className="text-[11px] text-zinc-300 leading-relaxed">{qa.answer}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Lesson Sidebar: Comments and Discussion Board */}
        <div className="space-y-4" id="discussion-board-panel">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-zinc-300">Discussion Room</h3>
          </div>

          {/* Comment submission form */}
          <form onSubmit={handlePostComment} className="flex gap-2">
            <input
              id="comment-input-field"
              type="text"
              required
              placeholder="Post a query or feedback..."
              className="flex-1 bg-zinc-900 border border-zinc-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3 py-2 text-xs text-zinc-200 transition-colors"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            <button
              id="comment-submit-btn"
              type="submit"
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer shrink-0"
              title="Post Query"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          {/* Comment list */}
          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
            {comments.map((comment) => (
              <div 
                key={comment.id}
                className="p-3 bg-zinc-900 border border-zinc-850 rounded-xl space-y-1.5 transition-colors"
                id={`comment-card-${comment.id}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="h-5.5 w-5.5 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] font-semibold text-zinc-400">
                      <User className="h-3 w-3" />
                    </div>
                    <span className="text-[10px] font-semibold text-zinc-300">{comment.userName}</span>
                  </div>
                  <span className="text-[9px] text-zinc-500 font-mono">{comment.createdAt}</span>
                </div>

                <p className="text-[11px] text-zinc-400 leading-relaxed">{comment.content}</p>

                <div className="flex items-center justify-between pt-1 border-t border-zinc-850">
                  <button 
                    onClick={() => handleLikeComment(comment.id)}
                    className="flex items-center gap-1 text-[9px] text-zinc-500 hover:text-indigo-400 transition-colors cursor-pointer"
                    id={`btn-like-comment-${comment.id}`}
                  >
                    <Heart className="h-2.5 w-2.5 fill-transparent hover:fill-indigo-400" />
                    <span>Like ({comment.likes})</span>
                  </button>
                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-semibold">Verified</span>
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>
    </div>
  );
}
