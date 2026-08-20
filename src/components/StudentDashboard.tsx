import { User, Lesson, UserProgress } from '../types';
import { 
  Trophy, 
  BookOpen, 
  CheckCircle2, 
  Hourglass, 
  PlayCircle, 
  Sparkles, 
  ArrowRight,
  TrendingUp,
  Award
} from 'lucide-react';
import { motion } from 'motion/react';

interface StudentDashboardProps {
  user: User;
  lessons: Lesson[];
  progress: UserProgress[];
  setActiveTab: (tab: string) => void;
  onSelectLesson: (lesson: Lesson) => void;
}

export default function StudentDashboard({ 
  user, 
  lessons, 
  progress, 
  setActiveTab, 
  onSelectLesson 
}: StudentDashboardProps) {
  
  // Group lessons by course name to check which courses have been started
  const coursesMap: { [key: string]: Lesson[] } = {};
  lessons.forEach((lesson) => {
    const courseName = lesson.courseName || "General Studies";
    if (!coursesMap[courseName]) {
      coursesMap[courseName] = [];
    }
    coursesMap[courseName].push(lesson);
  });

  // A course is considered started if any lesson in it has user progress (started or completed)
  const startedCourses = Object.keys(coursesMap).filter(courseName => {
    const courseLessons = coursesMap[courseName];
    return courseLessons.some(lesson => 
      progress.some(p => p.lessonId === lesson.id && (p.status === 'started' || p.status === 'completed'))
    );
  });

  // Lessons belonging to started courses
  const startedCourseLessons = lessons.filter(lesson => {
    const courseName = lesson.courseName || "General Studies";
    return startedCourses.includes(courseName);
  });

  // Calculate analytics based on started courses
  const totalLessons = startedCourseLessons.length;
  const startedProgress = progress.filter(p => p.status === 'started');
  const completedProgress = progress.filter(p => 
    p.status === 'completed' && startedCourseLessons.some(l => l.id === p.lessonId)
  );
  
  const totalCompleted = completedProgress.length;
  const completionPercentage = totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0;
  
  // Estimate Study Time based on started courses
  const totalTimeEstimateMinutes = startedCourseLessons.reduce((acc, curr) => {
    const mins = parseInt(curr.duration) || 10;
    return acc + mins;
  }, 0);

  const completedTimeMinutes = lessons.reduce((acc, curr) => {
    const isCompleted = progress.some(p => p.lessonId === curr.id && p.status === 'completed');
    if (isCompleted) {
      return acc + (parseInt(curr.duration) || 10);
    }
    return acc;
  }, 0);

  // Milestones
  const milestones = [
    {
      id: 'bronze',
      name: 'Pioneer Badge',
      description: 'Log in and register your student portal',
      unlocked: true,
      badgeColor: 'text-amber-600 border-amber-600/30 bg-amber-500/5'
    },
    {
      id: 'silver',
      name: 'Active Scholar',
      description: 'Start or complete your very first lesson',
      unlocked: progress.length > 0,
      badgeColor: 'text-zinc-300 border-zinc-300/30 bg-zinc-400/5'
    },
    {
      id: 'gold',
      name: 'Apex Master',
      description: 'Complete 100% of all curriculum materials',
      unlocked: totalLessons > 0 && totalCompleted === totalLessons,
      badgeColor: 'text-yellow-500 border-yellow-500/30 bg-yellow-500/5'
    }
  ];

  // Active lessons in progress or unstarted
  const activeLessons = lessons.map(lesson => {
    const prog = progress.find(p => p.lessonId === lesson.id);
    return {
      ...lesson,
      status: prog ? prog.status : 'unstarted'
    };
  }).filter(l => l.status !== 'completed').slice(0, 3);

  return (
    <div className="space-y-6" id="student-dashboard-root">
      {/* Welcome Hero Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 p-6 rounded-2xl bg-zinc-900 border border-zinc-800 relative overflow-hidden flex flex-col justify-between min-h-[180px]">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-purple-500/5 pointer-events-none" />
          <div className="space-y-2 z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-medium uppercase tracking-wider">
              <Sparkles className="h-3 w-3" />
              <span>Learning Dashboard</span>
            </div>
            <h1 className="text-xl md:text-2xl font-semibold text-white tracking-tight">
              Welcome back, {user.name}!
            </h1>
            <p className="text-xs text-zinc-400 max-w-lg leading-relaxed">
              Your professional curriculum is dynamically populated below. Finish lectures to unlock qualifications and certificate points.
            </p>
          </div>
          <div className="flex items-center gap-4 mt-4 pt-4 border-t border-zinc-800 z-10 text-xs">
            <span className="text-zinc-500">Suggested Action:</span>
            <button 
              onClick={() => setActiveTab('lessons')}
              className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition-all group cursor-pointer"
            >
              <span>Explore course catalog</span>
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Dynamic Circular Progress Card */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col items-center justify-center text-center">
          <div className="relative flex items-center justify-center">
            {/* SVG Progress Circle */}
            <svg className="w-24 h-24 transform -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="38"
                stroke="currentColor"
                strokeWidth="6"
                className="text-zinc-800"
                fill="transparent"
              />
              <circle
                cx="48"
                cy="48"
                r="38"
                stroke="currentColor"
                strokeWidth="6"
                className="text-indigo-400 transition-all duration-500"
                strokeDasharray={2 * Math.PI * 38}
                strokeDashoffset={2 * Math.PI * 38 * (1 - completionPercentage / 100)}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-lg font-bold text-white font-mono">{completionPercentage}%</span>
              <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-widest mt-0.5">Done</p>
            </div>
          </div>
          <h2 className="text-xs font-semibold text-zinc-300 mt-4">Curriculum Progress</h2>
          <p className="text-[11px] text-zinc-500 mt-1">
            {totalCompleted} of {totalLessons} modules finished
          </p>
        </div>
      </div>

      {/* Analytics Widgets row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="stats-grid-row">
        <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block uppercase tracking-wider font-semibold">Total Lessons</span>
            <span className="text-base font-bold text-white font-mono leading-none">{totalLessons}</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400 shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block uppercase tracking-wider font-semibold">Completions</span>
            <span className="text-base font-bold text-white font-mono leading-none">{totalCompleted}</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0">
            <Hourglass className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block uppercase tracking-wider font-semibold">Completed Time</span>
            <span className="text-base font-bold text-white font-mono leading-none">{completedTimeMinutes} <span className="text-xs font-normal text-zinc-500 font-sans">mins</span></span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block uppercase tracking-wider font-semibold">Total Course</span>
            <span className="text-base font-bold text-white font-mono leading-none">{totalTimeEstimateMinutes} <span className="text-xs font-normal text-zinc-500 font-sans">mins</span></span>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Next Lessons Queue */}
        <div className="lg:col-span-2 space-y-4" id="lessons-resume-panel">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-300">Resume Studies</h3>
            <button 
              onClick={() => setActiveTab('lessons')}
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
            >
              See all modules ({totalLessons})
            </button>
          </div>

          <div className="space-y-3">
            {activeLessons.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-zinc-900/60 border border-dashed border-zinc-800 text-zinc-500">
                <CheckCircle2 className="h-8 w-8 text-indigo-500/40 mx-auto mb-2" />
                <p className="text-xs font-medium">All caught up! You completed every available lesson.</p>
              </div>
            ) : (
              activeLessons.map((lesson) => (
                <div 
                  key={lesson.id}
                  className="p-4 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                  id={`resume-lesson-${lesson.id}`}
                >
                  <div className="flex items-start gap-3.5">
                    {lesson.thumbnailUrl ? (
                      <img 
                        src={lesson.thumbnailUrl} 
                        alt={lesson.title} 
                        className="w-14 h-14 rounded-lg object-cover bg-zinc-950 shrink-0 border border-zinc-800"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-zinc-950 flex items-center justify-center shrink-0 border border-zinc-800">
                        <BookOpen className="h-5 w-5 text-zinc-600" />
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider ${
                          lesson.type === 'video' ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'
                        }`}>
                          {lesson.type}
                        </span>
                        <span className="text-[10px] text-zinc-500">{lesson.duration}</span>
                      </div>
                      <h4 className="text-xs font-semibold text-zinc-200 line-clamp-1">{lesson.title}</h4>
                      <p className="text-[10px] text-zinc-500 line-clamp-1">{lesson.description}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => onSelectLesson(lesson)}
                    className="self-end sm:self-center flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-indigo-600 hover:text-white text-zinc-300 text-xs font-medium transition-all cursor-pointer group shrink-0"
                    id={`resume-btn-${lesson.id}`}
                  >
                    <PlayCircle className="h-3.5 w-3.5 text-indigo-400 group-hover:text-white" />
                    <span>{lesson.status === 'started' ? 'Resume' : 'Start'}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Milestones / Qualifications panel */}
        <div className="space-y-4" id="achievements-badges-panel">
          <h3 className="text-sm font-semibold text-zinc-300">My Milestones</h3>
          
          <div className="space-y-3">
            {milestones.map((ms) => (
              <div 
                key={ms.id}
                className={`p-4 rounded-xl border flex gap-3.5 transition-opacity ${
                  ms.unlocked 
                    ? 'bg-zinc-900 border-zinc-800 opacity-100' 
                    : 'bg-zinc-900/40 border-zinc-800/40 opacity-50'
                }`}
                id={`milestone-badge-${ms.id}`}
              >
                <div className={`h-11 w-11 rounded-xl border shrink-0 flex items-center justify-center ${ms.badgeColor}`}>
                  {ms.id === 'gold' ? (
                    <Trophy className="h-5 w-5" />
                  ) : (
                    <Award className="h-5 w-5" />
                  )}
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-semibold text-zinc-200">{ms.name}</h4>
                    {ms.unlocked ? (
                      <span className="text-[9px] font-bold text-indigo-400 bg-indigo-500/10 px-1.5 py-0.2 rounded uppercase">
                        Active
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold text-zinc-500 bg-zinc-800 px-1.5 py-0.2 rounded uppercase">
                        Locked
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-400 leading-relaxed">{ms.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
