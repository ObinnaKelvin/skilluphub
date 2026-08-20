import { useState, useEffect, FormEvent } from 'react';
import { User, Lesson, UserProgress } from '../types';
import { api } from '../lib/api';
import { 
  Bell, 
  Mail, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw, 
  Sliders, 
  Shield, 
  Send, 
  History,
  Info,
  Clock,
  Sparkles,
  Edit3,
  Save,
  XCircle,
  Lock,
  Check
} from 'lucide-react';
import { motion } from 'motion/react';

interface SettingsProps {
  user: User;
  lessons: Lesson[];
  progress: UserProgress[];
  onRefreshProgress: () => void;
  onUpdateUser?: (updatedUser: User) => void;
}

interface SimulatedEmail {
  id: string;
  recipient: string;
  subject: string;
  body: string;
  timestamp: string;
  status: string;
}

export default function Settings({ user, lessons, progress, onRefreshProgress, onUpdateUser }: SettingsProps) {
  // Account Information editing states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editEmail, setEditEmail] = useState(user.email);
  const [editRole, setEditRole] = useState<'instructor' | 'student'>(user.role);
  const [updating, setUpdating] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Sync edits if user prop changes externally
  useEffect(() => {
    setEditName(user.name);
    setEditEmail(user.email);
    setEditRole(user.role);
  }, [user]);

  const handleSaveProfile = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!editName.trim() || !editEmail.trim()) {
      setSaveError("Name and email destination cannot be empty.");
      return;
    }

    setUpdating(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const updated = await api.updateProfile({
        name: editName.trim(),
        email: editEmail.trim().toLowerCase(),
        role: editRole
      });
      
      if (onUpdateUser) {
        onUpdateUser(updated);
      }
      setSaveSuccess(true);
      setIsEditing(false);
      
      // Auto fade out success banner
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      console.error("Profile update error: ", err);
      setSaveError(err.message || "Failed to update profile details.");
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelEdit = () => {
    setEditName(user.name);
    setEditEmail(user.email);
    setEditRole(user.role);
    setSaveError(null);
    setIsEditing(false);
  };

  // Toggle states
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(() => {
    return localStorage.getItem('apex_inactivity_reminders') === 'enabled';
  });

  const [simulatedEmails, setSimulatedEmails] = useState<SimulatedEmail[]>(() => {
    const saved = localStorage.getItem(`apex_simulated_emails_${user.id}`);
    return saved ? JSON.parse(saved) : [];
  });

  // State override to easily let users test the 48h inactivity condition
  const [mockLastCompletedAt, setMockLastCompletedAt] = useState<string | null>(() => {
    return localStorage.getItem(`apex_mock_completed_at_${user.id}`);
  });

  const [notificationPermission, setNotificationPermission] = useState<string>('default');
  const [checking, setChecking] = useState(false);
  const [testResult, setTestResult] = useState<{
    status: 'active' | 'inactive';
    hoursSinceLastCompletion: number;
    triggered: boolean;
    error?: string;
  } | null>(null);

  // Sync notification permissions
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  // Persist settings
  const handleToggleReminders = async () => {
    const nextState = !remindersEnabled;
    setRemindersEnabled(nextState);
    localStorage.setItem('apex_inactivity_reminders', nextState ? 'enabled' : 'disabled');

    // Request browser notification permission if enabling
    if (nextState && 'Notification' in window && Notification.permission === 'default') {
      try {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
      } catch (err) {
        console.error("Failed to request notification permission", err);
      }
    }
  };

  // Live countdown timer state
  const [currentTime, setCurrentTime] = useState<number>(Date.now());

  // Keep countdown running in real-time
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Find if any course/lesson has been started and get the latest activity timestamp
  const getLatestActivityTime = () => {
    if (mockLastCompletedAt) {
      return new Date(mockLastCompletedAt).getTime();
    }
    
    if (progress.length === 0) {
      return null;
    }
    
    let maxTime = 0;
    progress.forEach(p => {
      if (p.completedAt) {
        const t = new Date(p.completedAt).getTime();
        if (t > maxTime) maxTime = t;
      }
      if (p.lastAccessedAt) {
        const t = new Date(p.lastAccessedAt).getTime();
        if (t > maxTime) maxTime = t;
      }
    });
    
    return maxTime > 0 ? maxTime : null;
  };

  // Helper to format remaining time as HH:MM:SS
  const getFormattedRemainingTime = () => {
    if (!remindersEnabled) {
      return "--:--:--";
    }

    const latestTime = getLatestActivityTime();
    if (!latestTime) {
      return "48:00:00";
    }

    const deadline = latestTime + 48 * 60 * 60 * 1000;
    const remainingMs = deadline - currentTime;

    if (remainingMs <= 0) {
      return "00:00:00";
    }

    const totalSeconds = Math.floor(remainingMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const pad = (num: number) => String(num).padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  };

  // Trigger simulated reminder when countdown reaches absolute 0
  const triggerZeroInactivityReminder = async (latestTime: number) => {
    try {
      const formattedDate = new Date(latestTime).toLocaleDateString(undefined, {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      const subject = "⚠️ SkillUp Hub: 48-Hour Inactivity Deadline Reached!";
      const emailBody = `
Dear ${user.name},

Your study inactivity countdown has reached 00:00:00!

It has been over 48 hours since your last recorded study activity on ${formattedDate}. Consistent effort is key to unlocking complete mastery.

• Student: ${user.name} (${user.email})
• Last Studied Activity: ${formattedDate}
• Inactivity Status: Deadline Exceeded (00:00:00 remaining)

👉 Pick up where you left off right now and keep your learning streak alive: ${window.location.origin}

Best regards,
The SkillUp Hub Academic Board
      `.trim();

      // Trigger standard Browser Notification as well
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('SkillUp Hub - Inactivity Deadline Reached', {
            body: `Hey ${user.name}! Your 48-hour study countdown has run out. Come back and resume your progress now!`,
            icon: '/favicon.ico'
          });
        } catch (e) {
          console.error("Browser notification failed", e);
        }
      }

      // Send actual server-side simulated email notification
      const res = await api.sendEmailNotification(user.email, subject, emailBody);

      // Log into visual simulated emails
      const newEmail: SimulatedEmail = {
        id: `email-${Date.now()}`,
        recipient: res.recipient || user.email,
        subject: res.subject || subject,
        body: res.body || emailBody,
        timestamp: res.timestamp || new Date().toISOString(),
        status: 'Delivered'
      };

      setSimulatedEmails(prev => {
        const updated = [newEmail, ...prev].slice(0, 15);
        localStorage.setItem(`apex_simulated_emails_${user.id}`, JSON.stringify(updated));
        return updated;
      });

    } catch (err) {
      console.error("Failed to send zero-countdown email", err);
    }
  };

  // Monitor countdown to trigger reminder at 0
  useEffect(() => {
    const latestTime = getLatestActivityTime();
    if (!latestTime) return;

    const deadline = latestTime + 48 * 60 * 60 * 1000;
    const remaining = deadline - currentTime;

    if (remaining <= 0 && remindersEnabled) {
      const storageKey = `apex_zero_triggered_${user.id}_${latestTime}`;
      const alreadyTriggered = localStorage.getItem(storageKey) === 'true';

      if (!alreadyTriggered) {
        localStorage.setItem(storageKey, 'true');
        triggerZeroInactivityReminder(latestTime);
      }
    }
  }, [currentTime, remindersEnabled, progress, mockLastCompletedAt]);

  // Helper to get actual completed modules
  const getActualCompletions = () => {
    return progress.filter(p => p.status === 'completed');
  };

  const getInactivityDetails = () => {
    // Check if we have a manual mock override active
    if (mockLastCompletedAt) {
      const lastTime = new Date(mockLastCompletedAt).getTime();
      const diffMs = Date.now() - lastTime;
      const diffHours = Math.floor(diffMs / (3600 * 1000));
      return {
        hasCompletions: true,
        lastCompletedDate: mockLastCompletedAt,
        hoursSince: diffHours,
        isMocked: true,
        moduleName: "Simulated Custom Module (Override Mode)"
      };
    }

    if (progress.length === 0) {
      return {
        hasCompletions: false,
        lastCompletedDate: null,
        hoursSince: Infinity,
        isMocked: false,
        moduleName: null
      };
    }

    // Find latest activity record (either completed or started)
    let latestRecord = progress[0];
    let maxTime = 0;
    
    progress.forEach(p => {
      const accessTime = p.lastAccessedAt ? new Date(p.lastAccessedAt).getTime() : 0;
      const compTime = p.completedAt ? new Date(p.completedAt).getTime() : 0;
      const t = Math.max(accessTime, compTime);
      if (t > maxTime) {
        maxTime = t;
        latestRecord = p;
      }
    });

    const lastCompletedDate = latestRecord.completedAt || latestRecord.lastAccessedAt || new Date().toISOString();
    const lastTime = new Date(lastCompletedDate).getTime();
    const diffMs = Date.now() - lastTime;
    const diffHours = Math.floor(diffMs / (3600 * 1000));
    
    const associatedLesson = lessons.find(l => l.id === latestRecord.lessonId);
    
    return {
      hasCompletions: true,
      lastCompletedDate,
      hoursSince: diffHours,
      isMocked: false,
      moduleName: associatedLesson ? associatedLesson.title : "Unknown Course Module"
    };
  };

  const info = getInactivityDetails();
  const isInactiveOver48h = info.hoursSince > 48;

  // Manual mocks to make testing painless
  const handleSetMockActive = () => {
    // Set completion to 2 hours ago
    const twoHoursAgo = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    setMockLastCompletedAt(twoHoursAgo);
    localStorage.setItem(`apex_mock_completed_at_${user.id}`, twoHoursAgo);
    setTestResult(null);
  };

  const handleSetMockInactive = () => {
    // Set completion to 3 days ago (72 hours)
    const threeDaysAgo = new Date(Date.now() - 72 * 3600 * 1000).toISOString();
    setMockLastCompletedAt(threeDaysAgo);
    localStorage.setItem(`apex_mock_completed_at_${user.id}`, threeDaysAgo);
    setTestResult(null);
  };

  const handleClearMocks = () => {
    setMockLastCompletedAt(null);
    localStorage.removeItem(`apex_mock_completed_at_${user.id}`);
    setTestResult(null);
  };

  // Main check & reminder dispatcher
  const handleCheckInactivity = async () => {
    setChecking(true);
    setTestResult(null);
    
    // Wait slightly to simulate background processor checking
    await new Promise(resolve => setTimeout(resolve, 800));

    const currentInfo = getInactivityDetails();
    const isInactive = currentInfo.hoursSince > 48;

    if (!remindersEnabled) {
      setTestResult({
        status: isInactive ? 'inactive' : 'active',
        hoursSinceLastCompletion: currentInfo.hoursSince === Infinity ? 999 : currentInfo.hoursSince,
        triggered: false,
        error: "Reminders are disabled in settings! Toggle them on to dispatch reminders."
      });
      setChecking(false);
      return;
    }

    let triggered = false;
    let errorMsg = undefined;

    if (isInactive) {
      triggered = true;

      // 1. Trigger Browser Notification
      if ('Notification' in window) {
        if (Notification.permission === 'granted') {
          try {
            new Notification('SkillUp Hub - Inactivity Reminder', {
              body: `Hey ${user.name}! It has been over 48 hours since you completed a course. Pick up where you left off and keep your skills sharp!`,
              icon: '/favicon.ico'
            });
          } catch (e: any) {
            console.error(e);
            errorMsg = "Browser Notification failed (permission restriction inside iframe), using custom in-app alerts.";
          }
        } else if (Notification.permission !== 'denied') {
          const res = await Notification.requestPermission();
          setNotificationPermission(res);
          if (res === 'granted') {
            new Notification('SkillUp Hub - Inactivity Reminder', {
              body: `Hey ${user.name}! It has been over 48 hours since your last course completion. Come back and study!`,
              icon: '/favicon.ico'
            });
          } else {
            errorMsg = "Browser notification permission denied. Using standard visual alerts.";
          }
        } else {
          errorMsg = "Browser notification permission was previously denied. Custom in-app reminders will act as fail-safe.";
        }
      }

      // 2. Send Simulated Email (Calling Server proxy endpoint)
      try {
        const subject = "📚 We miss you on SkillUp Hub! Keep your learning streak alive";
        const emailBody = `
Dear ${user.name},

We noticed it has been over 48 hours (${currentInfo.hoursSince === Infinity ? 'no history' : currentInfo.hoursSince + ' hours'}) since you last completed a course module or milestone on SkillUp Hub.

Learning complex topics requires continuous, consistent effort! Just 10 minutes a day can help reinforce your technical expertise and professional growth.

Here is a summary of your profile status:
• Active Student: ${user.name} (${user.email})
• Last Completed Module: ${currentInfo.moduleName || 'None registered'}
• Current Inactivity Duration: ${currentInfo.hoursSince === Infinity ? 'Unregistered history' : currentInfo.hoursSince + ' hours'}

👉 Resume your curriculum here: ${window.location.origin}

Keep up the great work,
The SkillUp Hub Curriculum Team
        `.trim();

        const res = await api.sendEmailNotification(user.email, subject, emailBody);
        
        // Add to email simulation history logs
        const newEmail: SimulatedEmail = {
          id: `email-${Date.now()}`,
          recipient: res.recipient || user.email,
          subject: res.subject || subject,
          body: res.body || emailBody,
          timestamp: res.timestamp || new Date().toISOString(),
          status: 'Delivered'
        };

        const updatedEmails = [newEmail, ...simulatedEmails].slice(0, 15);
        setSimulatedEmails(updatedEmails);
        localStorage.setItem(`apex_simulated_emails_${user.id}`, JSON.stringify(updatedEmails));

      } catch (err: any) {
        console.error("Failed to send simulation email", err);
        errorMsg = errorMsg ? `${errorMsg} Also: Server-side email failed to route.` : 'Failed to send server-side simulation email.';
      }
    }

    setTestResult({
      status: isInactive ? 'inactive' : 'active',
      hoursSinceLastCompletion: currentInfo.hoursSince === Infinity ? 999 : currentInfo.hoursSince,
      triggered,
      error: errorMsg
    });

    setChecking(false);
  };

  const handleClearEmailLogs = () => {
    setSimulatedEmails([]);
    localStorage.removeItem(`apex_simulated_emails_${user.id}`);
  };

  return (
    <div className="space-y-6" id="settings-component-root">
      {/* Settings Intro Hero */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-purple-500/5 pointer-events-none" />
        <div className="space-y-2 z-10 relative">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-medium uppercase tracking-wider">
            <Sliders className="h-3 w-3" />
            <span>Preference Customization</span>
          </div>
          <h1 className="text-xl font-semibold text-white tracking-tight">System & Account Settings</h1>
          <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
            Manage your learning milestones, visual indicators, email setups, and browser notification reminders to maintain consistent study habits.
          </p>
        </div>
      </div>

      {/* Main Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Columns - Settings Panels */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Notifications Setting Panel */}
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5" id="notification-reminder-settings">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-200">Study Inactivity Reminders</h3>
                  <p className="text-[10px] text-zinc-500">Auto-triggers alerts if inactive for over 48 hours</p>
                </div>
              </div>

              {/* Slider Toggle */}
              <button 
                id="toggle-inactivity-reminders"
                onClick={handleToggleReminders}
                className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 focus:ring-offset-zinc-900"
                style={{ backgroundColor: remindersEnabled ? '#4f46e5' : '#27272a' }}
              >
                <span className="sr-only">Enable inactivity reminders</span>
                <span
                  className="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"
                  style={{ transform: remindersEnabled ? 'translateX(20px)' : 'translateX(0px)' }}
                />
              </button>
            </div>

            {/* Inactivity Logic Summary Card */}
            <div className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-800/50 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400 font-medium flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-zinc-500" />
                  Learning Activity Health Check
                </span>
                {info.isMocked && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[9px] font-bold uppercase tracking-wider border border-amber-500/20">
                    Mock Override
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Last Study Activity</span>
                  <p className="text-xs font-semibold text-zinc-200 truncate" title={info.moduleName || "No course started yet"}>
                    {info.moduleName || "No Course Started Yet"}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {info.lastCompletedDate ? new Date(info.lastCompletedDate).toLocaleDateString(undefined, {
                      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                    }) : "Waiting for course start"}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Live Inactivity Timer</span>
                  <div className="flex items-center gap-2">
                    <p className={`text-lg font-mono font-bold tracking-widest px-2.5 py-1 rounded-lg border shadow-inner inline-block min-w-[110px] text-center transition-colors ${
                      remindersEnabled 
                        ? 'text-indigo-400 bg-zinc-950/80 border-zinc-800' 
                        : 'text-zinc-600 bg-zinc-950/40 border-zinc-900/60'
                    }`}>
                      {getFormattedRemainingTime()}
                    </p>
                    <span className="text-[10px] text-zinc-500 font-semibold">/ 48:00:00</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    {!remindersEnabled ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-500">
                        <span className="h-2 w-2 rounded-full bg-zinc-700" />
                        Reminders Disabled (Timer Off)
                      </span>
                    ) : getLatestActivityTime() === null ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-500">
                        <span className="h-2 w-2 rounded-full bg-zinc-600 animate-pulse" />
                        Awaiting Course Start
                      </span>
                    ) : getFormattedRemainingTime() === "00:00:00" ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-400">
                        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                        Inactivity Due (00:00:00)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                        Study Window Active
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Simulation Controls for testing */}
            <div className="space-y-2.5 pt-1.5">
              <h4 className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Interactive Developer Sandbox (Test Reminders Instantly)
              </h4>
              <p className="text-[10px] text-zinc-500 leading-relaxed">
                Because 48 hours is a long time to wait, use these quick state controls to simulate either an "Active" user or "Inactive" user, then execute the checker to see the instant push and email notification.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  id="btn-mock-active"
                  onClick={handleSetMockActive}
                  className="px-3 py-1.5 rounded-lg text-[10px] font-semibold bg-zinc-800 hover:bg-zinc-700/80 border border-zinc-700 text-zinc-200 transition-all cursor-pointer"
                >
                  Set Last Completion to 2h ago (Active)
                </button>
                <button
                  id="btn-mock-inactive"
                  onClick={handleSetMockInactive}
                  className="px-3 py-1.5 rounded-lg text-[10px] font-semibold bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 transition-all cursor-pointer"
                >
                  Set Last Completion to 72h ago (Inactive)
                </button>
                {mockLastCompletedAt && (
                  <button
                    onClick={handleClearMocks}
                    className="px-2.5 py-1.5 rounded-lg text-[10px] font-semibold bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition-all cursor-pointer"
                  >
                    Reset Overrides
                  </button>
                )}
              </div>

              {/* Action trigger button */}
              <div className="pt-2">
                <button
                  id="btn-run-inactivity-check"
                  disabled={checking}
                  onClick={handleCheckInactivity}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition-all cursor-pointer shadow-md shadow-indigo-600/10"
                >
                  {checking ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      <span>Processing Activity Analysis...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>Run 48h Inactivity Health Check Now</span>
                    </>
                  )}
                </button>
              </div>

              {/* Result display */}
              {testResult && (
                <div className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1.5 animate-fadeIn ${
                  testResult.triggered 
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-zinc-300' 
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}>
                  <div className="flex items-center gap-2 font-semibold">
                    {testResult.triggered ? (
                      <>
                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                        <span className="text-emerald-400">Trigger Alert Success!</span>
                      </>
                    ) : (
                      <>
                        <Info className="h-4 w-4 text-zinc-400" />
                        <span className="text-zinc-200">Activity Check Finished</span>
                      </>
                    )}
                  </div>
                  <p>
                    {testResult.triggered 
                      ? `Reminders successfully dispatched! A Browser Notification was spawned (with payload text) and a simulated email dispatch request was sent to: ${user.email}.`
                      : `The user was found to be in the "Active" range (${testResult.hoursSinceLastCompletion} hours since last completed module). No reminders were needed.`
                    }
                  </p>
                  {testResult.error && (
                    <p className="text-[10px] text-amber-400 font-mono pt-1">
                      ⚠️ Note: {testResult.error}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Simulated Email Delivery History logs */}
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4" id="simulated-email-logs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-zinc-950 flex items-center justify-center text-zinc-400 border border-zinc-800">
                  <History className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">Simulated Email Inbox Logs</h3>
              </div>
              
              {simulatedEmails.length > 0 && (
                <button 
                  onClick={handleClearEmailLogs}
                  className="text-[10px] text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                >
                  Clear logs
                </button>
              )}
            </div>

            {simulatedEmails.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-zinc-950/20 border border-dashed border-zinc-800 text-zinc-500 text-xs">
                <Mail className="h-6 w-6 mx-auto mb-2 opacity-30" />
                <p>No simulated emails sent yet. Trigger a 48h inactivity reminder to view sent logs.</p>
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[320px] overflow-y-auto pr-1" id="email-logs-container">
                {simulatedEmails.map((email) => (
                  <div key={email.id} className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-2 text-[11px] hover:border-zinc-700/60 transition-all">
                    <div className="flex items-center justify-between text-[10px] text-zinc-500 border-b border-zinc-900 pb-1.5">
                      <span className="font-mono text-indigo-400">SMTP: Simulated Dispatch</span>
                      <span>{new Date(email.timestamp).toLocaleTimeString()}</span>
                    </div>

                    <div className="grid grid-cols-[55px_1fr] gap-x-1.5 gap-y-0.5 text-zinc-400">
                      <span className="text-zinc-500 font-semibold">To:</span>
                      <span className="text-zinc-300">{email.recipient}</span>
                      
                      <span className="text-zinc-500 font-semibold">Subject:</span>
                      <span className="text-zinc-200 font-medium">{email.subject}</span>
                    </div>

                    <div className="p-2.5 bg-zinc-950 rounded-lg text-zinc-400 font-mono text-[10px] leading-relaxed whitespace-pre-wrap overflow-x-auto border border-zinc-900">
                      {email.body}
                    </div>

                    <div className="flex items-center gap-1 text-[9px] text-emerald-400 font-semibold">
                      <CheckCircle className="h-3 w-3" />
                      <span>SMTP Status: {email.status} (Verified)</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar - Guide / Account Profile details */}
        <div className="space-y-6">
          {/* Account Overview Box */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4" id="account-info-box">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">My Account Information</h3>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1 text-[10px] text-indigo-400 hover:text-indigo-300 transition-colors font-bold cursor-pointer bg-indigo-500/10 hover:bg-indigo-500/20 px-2.5 py-1 rounded-md border border-indigo-500/20"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>Edit Details</span>
                </button>
              )}
            </div>

            {/* Save Alerts */}
            {saveSuccess && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] flex items-center gap-1.5 font-medium animate-fadeIn">
                <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Profile details saved successfully!</span>
              </div>
            )}
            
            {saveError && (
              <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] flex items-center gap-1.5 font-medium animate-fadeIn">
                <XCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 pt-1">
                <div className="space-y-1">
                  <label className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block">Profile Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs focus:outline-none focus:border-indigo-500 font-medium transition-all"
                    placeholder="e.g. Alex Rivera"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block">Email Destination</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-200 font-mono text-xs focus:outline-none focus:border-indigo-500 transition-all"
                    placeholder="e.g. alex@rivera.com"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block">Role Privileges</label>
                  {user.role === 'instructor' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setEditRole('student')}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all text-center capitalize cursor-pointer ${
                          editRole === 'student'
                            ? 'bg-zinc-950 border-indigo-500/40 text-indigo-400 font-semibold'
                            : 'bg-zinc-950/40 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        Student
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditRole('instructor')}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all text-center capitalize cursor-pointer ${
                          editRole === 'instructor'
                            ? 'bg-zinc-950 border-indigo-500/40 text-indigo-400 font-semibold'
                            : 'bg-zinc-950/40 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        Instructor
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-950/40 border border-zinc-800 text-[10px] text-zinc-500">
                      <span className="capitalize font-mono text-zinc-400">{editRole}</span>
                      <span className="flex items-center gap-1 text-[9px] text-zinc-500 uppercase tracking-tight">
                        <Lock className="h-3 w-3 text-zinc-600" />
                        Instructor Only
                      </span>
                    </div>
                  )}
                  <p className="text-[9px] text-zinc-500 leading-normal">
                    {user.role === 'instructor' 
                      ? "As an Instructor/Administrator, you are privileged to upgrade or downgrade user accounts." 
                      : "Role privileges are locked. Contact an academic lead to elevate account tiers."
                    }
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-800/40">
                  <button
                    type="button"
                    disabled={updating}
                    onClick={handleCancelEdit}
                    className="py-2 rounded-lg text-[11px] font-bold bg-zinc-800 hover:bg-zinc-750 text-zinc-400 hover:text-zinc-300 transition-colors cursor-pointer text-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updating}
                    className="py-2 rounded-lg text-[11px] font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer flex items-center justify-center gap-1"
                  >
                    {updating ? (
                      <RefreshCw className="h-3 w-3 animate-spin" />
                    ) : (
                      <Save className="h-3 w-3" />
                    )}
                    <span>Save Details</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="flex flex-col p-3 rounded-xl bg-zinc-950 border border-zinc-800/60 text-xs">
                  <span className="text-[10px] text-zinc-500 font-semibold block mb-0.5">Profile Name</span>
                  <span className="text-zinc-200 font-semibold text-sm">{user.name}</span>
                </div>

                <div className="flex flex-col p-3 rounded-xl bg-zinc-950 border border-zinc-800/60 text-xs">
                  <span className="text-[10px] text-zinc-500 font-semibold block mb-0.5">Email Destination</span>
                  <span className="text-zinc-200 font-mono">{user.email}</span>
                </div>

                <div className="flex flex-col p-3 rounded-xl bg-zinc-950 border border-zinc-800/60 text-xs">
                  <span className="text-[10px] text-zinc-500 font-semibold block mb-0.5">Role Privileges</span>
                  <span className="text-indigo-400 font-semibold uppercase tracking-wider">{user.role}</span>
                </div>
              </div>
            )}
          </div>

          {/* Info Card explaining behavior */}
          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800/60 space-y-3" id="reminder-logic-guide">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1 text-zinc-300">
              <Shield className="h-4 w-4 text-indigo-400" />
              How reminders work
            </h3>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              SkillUp Hub is designed around continuous professional development. When you enable study reminders, a background task calculates the time passed since your last completed course lesson or milestone progress record.
            </p>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              If the difference exceeds **48 hours**, you will receive a secure desktop banner reminding you to return, alongside a comprehensive email detailing curriculum logs and direct links to resume your coursework.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
