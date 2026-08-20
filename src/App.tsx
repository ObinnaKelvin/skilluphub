import { useState, useEffect } from 'react';
import { User, Lesson, UserProgress } from './types';
import { api } from './lib/api';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import StudentDashboard from './components/StudentDashboard';
import LessonsList from './components/LessonsList';
import LessonView from './components/LessonView';
import InstructorDashboard from './components/InstructorDashboard';
import Settings from './components/Settings';
import UserProfile from './components/UserProfile';
import { GraduationCap, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progress, setProgress] = useState<UserProgress[]>([]);
  const [loading, setLoading] = useState(true);

  // Layout states
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'midnight' | 'light'>('dark');

  // Verify and load initial user state on mount
  useEffect(() => {
    const cachedUser = api.getCurrentUser();
    if (cachedUser) {
      setUser(cachedUser);
    }
    
    // Read cached theme choice if exists
    const cachedTheme = localStorage.getItem('apex_theme');
    if (cachedTheme === 'midnight' || cachedTheme === 'light' || cachedTheme === 'dark') {
      setTheme(cachedTheme);
    }

    setLoading(false);
  }, []);

  // Fetch core lessons and milestones
  const loadAppData = async () => {
    if (!user) return;
    try {
      const lessonsData = await api.getLessons();
      setLessons(lessonsData);

      const progressData = await api.getProgress();
      setProgress(progressData);
    } catch (err: any) {
      console.error("Failed to load platform materials:", err);
      // Clean up on token expiration or bad auth state
      if (err.message?.includes('token') || err.message?.includes('expired') || err.message?.includes('invalid')) {
        handleLogout();
      }
    }
  };

  useEffect(() => {
    if (user) {
      loadAppData();
    }
  }, [user]);

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    setActiveTab('dashboard');
    setSelectedLesson(null);
  };

  const handleLogout = () => {
    api.logout();
    setUser(null);
    setLessons([]);
    setProgress([]);
    setSelectedLesson(null);
  };

  const handleThemeChange = (nextTheme: 'dark' | 'midnight' | 'light') => {
    setTheme(nextTheme);
    localStorage.setItem('apex_theme', nextTheme);
  };

  const handleSelectLesson = (lesson: Lesson) => {
    setSelectedLesson(lesson);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-400 font-sans">
        <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 mb-4 animate-bounce">
          <GraduationCap className="h-5 w-5" />
        </div>
        <span className="text-xs font-semibold tracking-wider uppercase animate-pulse">Initializing Academy...</span>
      </div>
    );
  }

  // Render Login Portal if unauthenticated
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const isLight = theme === 'light';
  const isMidnight = theme === 'midnight';

  // Master Styling Matrix to enforce accessibility themes elegantly on the fly
  const themeClasses = 
    isMidnight 
      ? 'bg-black text-zinc-100 border-zinc-900 [&_aside]:bg-zinc-950 [&_aside]:border-zinc-900 [&_header]:bg-zinc-950 [&_header]:border-zinc-900 [&_input]:bg-black [&_input]:border-zinc-900 [&_textarea]:bg-black [&_textarea]:border-zinc-900 [&_select]:bg-black [&_select]:border-zinc-900 [&_div.bg-zinc-900]:bg-zinc-950 [&_div.border-zinc-800]:border-zinc-900 [&_div.bg-zinc-950\/20]:bg-black'
      : isLight
        ? 'bg-zinc-50 text-zinc-900 border-zinc-200 [&_aside]:bg-white [&_aside]:border-zinc-200 [&_aside_span]:text-zinc-500 [&_aside_button]:text-zinc-700 [&_aside_button]:hover:bg-zinc-100 [&_aside_button:hover_span]:text-zinc-900 [&_header]:bg-white [&_header]:border-zinc-200 [&_header_h1]:text-zinc-900 [&_header_span]:text-zinc-400 [&_h1]:text-zinc-900 [&_h2]:text-zinc-900 [&_h3]:text-zinc-900 [&_h4]:text-zinc-900 [&_p]:text-zinc-600 [&_span.text-zinc-300]:text-zinc-700 [&_span.text-zinc-200]:text-zinc-800 [&_span.text-zinc-400]:text-zinc-500 [&_span.text-zinc-500]:text-zinc-400 [&_input]:bg-white [&_input]:border-zinc-200 [&_input]:text-zinc-950 [&_input]:placeholder-zinc-400 [&_textarea]:bg-white [&_textarea]:border-zinc-200 [&_textarea]:text-zinc-950 [&_textarea]:placeholder-zinc-400 [&_select]:bg-white [&_select]:border-zinc-200 [&_select]:text-zinc-950 [&_div.bg-zinc-900]:bg-white [&_div.border-zinc-800]:border-zinc-200 [&_div.bg-zinc-950]:bg-zinc-100 [&_div.bg-zinc-900\/60]:bg-zinc-100 [&_div.bg-zinc-950\/20]:bg-zinc-100\/40 [&_div.bg-zinc-850]:bg-zinc-100 [&_div.border-zinc-850]:border-zinc-200 [&_table.bg-zinc-900\/40]:bg-zinc-50 [&_table_tr.hover:bg-zinc-900]:hover:bg-zinc-100 [&_table_tr]:border-zinc-100 [&_table_thead_tr]:bg-zinc-100 [&_table_thead_tr]:text-zinc-600 [&_table_td]:text-zinc-800 [&_table_th]:text-zinc-700 [&_thead]:border-zinc-200 [&_div.bg-zinc-900\/40]:bg-zinc-100/50 [&_div.bg-zinc-850\/40]:bg-zinc-100/40 [&_li]:text-zinc-700 [&_code]:bg-zinc-100 [&_code]:border-zinc-200 [&_code]:text-zinc-800 [&_div.prose-invert]:text-zinc-800'
        : 'bg-zinc-950 text-zinc-100 border-zinc-800'; // Default Slate Charcoal Dark Theme

  return (
    <div className={`min-h-screen flex font-sans transition-colors duration-200 overflow-hidden ${themeClasses}`}>
      
      {/* Platform Navigation Sidebar */}
      <Sidebar
        user={user}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setSelectedLesson(null); // Return to list view
        }}
        onLogout={handleLogout}
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      {/* Main Study Arena Canvas */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Responsive Header Topbar */}
        <Header
          user={user}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          activeTab={activeTab}
          activeLessonTitle={selectedLesson?.title}
          theme={theme}
          setTheme={handleThemeChange}
        />

        {/* Dynamic Study Space Frame */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto" id="study-space-wrapper">
            <AnimatePresence mode="wait">
              {selectedLesson ? (
                <motion.div
                  key={`lesson-${selectedLesson.id}`}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                >
                  <LessonView
                    lesson={selectedLesson}
                    progress={progress}
                    allLessons={lessons}
                    onSelectLesson={setSelectedLesson}
                    onBack={() => setSelectedLesson(null)}
                    onProgressUpdated={loadAppData}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={`tab-${activeTab}`}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                >
                  {activeTab === 'dashboard' && (
                    <StudentDashboard
                      user={user}
                      lessons={lessons}
                      progress={progress}
                      setActiveTab={setActiveTab}
                      onSelectLesson={handleSelectLesson}
                    />
                  )}

                  {activeTab === 'lessons' && (
                    <LessonsList
                      lessons={lessons}
                      progress={progress}
                      onSelectLesson={handleSelectLesson}
                    />
                  )}

                  {activeTab === 'instructor' && user.role === 'instructor' && (
                    <InstructorDashboard
                      lessons={lessons}
                      onRefreshLessons={loadAppData}
                      initialSubTab="upload-lesson"
                    />
                  )}

                  {activeTab === 'reports' && user.role === 'instructor' && (
                    <InstructorDashboard
                      lessons={lessons}
                      onRefreshLessons={loadAppData}
                      initialSubTab="reports"
                    />
                  )}

                  {activeTab === 'settings' && (
                    <Settings
                      user={user}
                      lessons={lessons}
                      progress={progress}
                      onRefreshProgress={loadAppData}
                      onUpdateUser={(updatedUser) => setUser(updatedUser)}
                    />
                  )}

                  {activeTab === 'profile' && (
                    <UserProfile
                      user={user}
                      lessons={lessons}
                      progress={progress}
                      setActiveTab={setActiveTab}
                      onSelectLesson={handleSelectLesson}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
