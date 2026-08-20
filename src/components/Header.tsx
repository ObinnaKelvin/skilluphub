import { User } from '../types';
import { 
  Menu, 
  UserCircle, 
  Sparkles,
  Sun,
  Moon,
  Eye,
  Settings
} from 'lucide-react';

interface HeaderProps {
  user: User;
  onOpenMobileSidebar: () => void;
  activeTab: string;
  activeLessonTitle?: string;
  theme: 'dark' | 'midnight' | 'light';
  setTheme: (theme: 'dark' | 'midnight' | 'light') => void;
}

export default function Header({ 
  user, 
  onOpenMobileSidebar, 
  activeTab, 
  activeLessonTitle,
  theme,
  setTheme
}: HeaderProps) {
  
  const getPageTitle = () => {
    if (activeLessonTitle) return activeLessonTitle;
    switch (activeTab) {
      case 'dashboard':
        return 'Learning Dashboard';
      case 'lessons':
        return 'Course Materials';
      case 'instructor':
        return 'Instructor Admin Console';
      case 'reports':
        return 'Assessment & Test Takers Reports';
      case 'settings':
        return 'User Settings';
      case 'profile':
        return 'My Profile Portfolio';
      default:
        return 'SkillUp Hub';
    }
  };

  const toggleTheme = () => {
    if (theme === 'dark') {
      setTheme('midnight');
    } else if (theme === 'midnight') {
      setTheme('light');
    } else {
      setTheme('dark');
    }
  };

  const getThemeLabel = () => {
    if (theme === 'dark') return 'Slate Dim';
    if (theme === 'midnight') return 'Midnight Black';
    return 'Light Slate';
  };

  return (
    <header id="app-topbar" className="h-16 border-b bg-zinc-900 border-zinc-800 flex items-center justify-between px-6 z-30 shrink-0">
      <div className="flex items-center gap-4">
        {/* Mobile Hamburger Drawer Trigger */}
        <button
          id="btn-mobile-sidebar-toggle"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Dynamic Navigation Title */}
        <div className="flex flex-col">
          <h1 className="text-sm font-semibold tracking-tight text-white line-clamp-1" id="topbar-page-title">
            {getPageTitle()}
          </h1>
          <span className="text-[10px] text-zinc-500 font-mono hidden sm:inline">
            Logged in as {user.email} ({user.role})
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Theme Accessibility Switcher */}
        <button
          id="btn-theme-selector"
          onClick={toggleTheme}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700/80 transition-all cursor-pointer group text-xs text-zinc-400"
          title="Toggle visual style and accessibility contrast"
        >
          {theme === 'dark' && <Moon className="h-3.5 w-3.5 text-blue-400" />}
          {theme === 'midnight' && <Eye className="h-3.5 w-3.5 text-indigo-400" />}
          {theme === 'light' && <Sun className="h-3.5 w-3.5 text-amber-500" />}
          <span className="font-semibold text-zinc-300 group-hover:text-white hidden md:inline">
            {getThemeLabel()}
          </span>
        </button>

        {/* User Badge indicator */}
        <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs">
          <div className="h-5 w-5 rounded-md bg-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <span className="font-semibold text-zinc-300 capitalize">{user.role} Portal</span>
        </div>
      </div>
    </header>
  );
}
