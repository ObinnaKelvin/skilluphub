import { User } from '../types';
import { 
  GraduationCap, 
  LayoutDashboard, 
  BookOpen, 
  BarChart3, 
  LogOut, 
  UserCircle,
  X,
  Settings,
  FileSpreadsheet
} from 'lucide-react';

interface SidebarProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ user, activeTab, setActiveTab, onLogout, isOpen, onClose }: SidebarProps) {
  const isInstructor = user.role === 'instructor';

  const menuItems = [
    {
      id: 'dashboard',
      label: 'My Dashboard',
      icon: LayoutDashboard,
      roles: ['student', 'instructor']
    },
    {
      id: 'lessons',
      label: 'Course Catalog',
      icon: BookOpen,
      roles: ['student', 'instructor']
    },
    {
      id: 'instructor',
      label: 'Instructor Room',
      icon: BarChart3,
      roles: ['instructor']
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: FileSpreadsheet,
      roles: ['instructor']
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      roles: ['student', 'instructor']
    }
  ];

  const visibleItems = menuItems.filter(item => item.roles.includes(user.role));

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    onClose(); // Close mobile drawer if open
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Sidebar Navigation */}
      <aside 
        id="app-sidebar"
        className={`fixed top-0 bottom-0 left-0 w-64 border-r bg-zinc-900 border-zinc-800 flex flex-col z-50 transition-transform duration-300 lg:translate-x-0 lg:static lg:h-screen lg:z-auto ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header Branding */}
        <div className="h-16 px-6 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/10">
              <GraduationCap className="h-5 w-5 text-white font-bold" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-white">SkillUp Hub</span>
              <span className="text-[10px] text-zinc-500 font-medium">Sleek Interface v1.0</span>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
            id="sidebar-close-btn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto" id="sidebar-nav-container">
          <span className="px-3 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block mb-2">
            Main Menu
          </span>
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-link-${item.id}`}
                onClick={() => handleTabClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer text-left ${
                  isActive 
                    ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' 
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-400' : 'text-zinc-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer profile & Sign Out */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/40" id="sidebar-profile-footer">
          <button
            id="sidebar-profile-card"
            onClick={() => {
              setActiveTab('profile');
              onClose();
            }}
            className={`w-full flex items-center gap-3 p-2 rounded-xl border mb-3 transition-all cursor-pointer text-left active:scale-[0.98] ${
              activeTab === 'profile'
                ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 font-medium'
                : 'bg-zinc-900 hover:bg-zinc-800/80 border-zinc-800/60 text-zinc-200'
            }`}
          >
            <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 transition-all ${
              activeTab === 'profile' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-zinc-800 text-zinc-400'
            }`}>
              <UserCircle className="h-5 w-5" />
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className={`text-xs font-semibold truncate ${activeTab === 'profile' ? 'text-indigo-400' : 'text-zinc-200'}`}>{user.name}</span>
              <span className={`text-[10px] capitalize ${activeTab === 'profile' ? 'text-indigo-400/80' : 'text-zinc-500'}`}>{user.role}</span>
            </div>
          </button>

          <button
            id="sidebar-logout-btn"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-zinc-400 hover:text-red-400 hover:bg-red-500/5 hover:border-red-500/10 border border-transparent transition-all cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
