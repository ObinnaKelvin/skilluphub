import React, { useState } from 'react';
import { api } from '../lib/api';
import { User } from '../types';
import { GraduationCap, Lock, Mail, Play, BookOpen, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.login(email, password);
      onLoginSuccess(response.user);
    } catch (err: any) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string) => {
    setError('');
    setLoading(true);
    try {
      const response = await api.login(demoEmail, 'password123');
      onLoginSuccess(response.user);
    } catch (err: any) {
      setError(err.message || 'Quick login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-950 text-zinc-100 font-sans">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(39,39,42,0.4)_0%,transparent_70%)] pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 md:p-8 z-10"
      >
        <div className="flex flex-col items-center mb-8 text-center" id="login-header">
          <div className="h-12 w-12 rounded-xl bg-indigo-600 flex items-center justify-center mb-3 shadow-lg shadow-indigo-600/20">
            <GraduationCap className="h-6 w-6 text-white font-bold" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white font-sans">SkillUp Hub</h1>
          <p className="text-xs text-zinc-400 mt-1">Unlock knowledge through elite training courses</p>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2.5"
            id="login-error-alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5" htmlFor="email-input">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                <Mail className="h-4 w-4" />
              </span>
              <input
                id="email-input"
                type="email"
                required
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 transition-colors"
                placeholder="you@apex.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5" htmlFor="password-input">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                <Lock className="h-4 w-4" />
              </span>
              <input
                id="password-input"
                type="password"
                required
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 transition-colors"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            id="login-submit-button"
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl py-2.5 text-sm transition-colors mt-2 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/20 disabled:opacity-50"
          >
            {loading ? (
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-zinc-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-zinc-900 px-3 text-zinc-500">Quick Sandbox Logins</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3" id="quick-login-grid">
          <button
            id="quick-login-instructor"
            type="button"
            onClick={() => handleQuickLogin('instructor@apex.edu')}
            disabled={loading}
            className="flex flex-col items-start p-3 bg-zinc-950/50 hover:bg-zinc-950 border border-zinc-800/80 hover:border-indigo-500/30 rounded-xl transition-all cursor-pointer group text-left"
          >
            <div className="flex items-center gap-1.5 mb-1">
              <GraduationCap className="h-3.5 w-3.5 text-indigo-400" />
              <span className="text-[11px] font-medium text-indigo-400">Instructor</span>
            </div>
            <span className="text-xs font-semibold text-zinc-200 group-hover:text-white line-clamp-1">Dr. S. Jenkins</span>
            <span className="text-[10px] text-zinc-500 mt-0.5">Full access</span>
          </button>

          <button
            id="quick-login-student"
            type="button"
            onClick={() => handleQuickLogin('student@apex.edu')}
            disabled={loading}
            className="flex flex-col items-start p-3 bg-zinc-950/50 hover:bg-zinc-950 border border-zinc-800/80 hover:border-purple-500/30 rounded-xl transition-all cursor-pointer group text-left"
          >
            <div className="flex items-center gap-1.5 mb-1">
              <BookOpen className="h-3.5 w-3.5 text-purple-400" />
              <span className="text-[11px] font-medium text-purple-400">Student</span>
            </div>
            <span className="text-xs font-semibold text-zinc-200 group-hover:text-white line-clamp-1">Alex Rivera</span>
            <span className="text-[10px] text-zinc-500 mt-0.5">Study & Track</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
