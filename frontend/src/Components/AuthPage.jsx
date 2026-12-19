import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, register } from '../api';
import { useTheme } from '../theme/ThemeContext';

const SUN_SVG = (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

const MOON_SVG = (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
  </svg>
);

export default function AuthPage() {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDemoLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await login('demo@schemachime.dev', 'DemoUser123!');
      navigate('/');
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(fullName, email, password);
      }
      navigate('/');
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
  return (
    <div className="min-h-screen w-full bg-[#F1F5F9] dark:bg-[#090D16] dark:bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_60%)] text-slate-900 dark:text-slate-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <span className="font-sans text-[24px] font-bold tracking-tight text-slate-900 dark:text-slate-100">Schema</span>
            <span className="font-sans text-[24px] font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-indigo-500 bg-clip-text text-transparent">Chime</span>
          </div>
          <button
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition"
          >
            {theme === 'light' ? MOON_SVG : SUN_SVG}
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-2">
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            {mode === 'login'
              ? 'Sign in to your Schema Chime account'
              : 'Join us to start monitoring your endpoints'}
          </p>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm dark:bg-rose-900/20 dark:border-rose-500/30 dark:text-rose-400">
              {error}
            </div>
          )}

          {mode === 'register' ? (
            <>
              <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase">Full name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
              />
            </>
          ) : null}

          <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase">Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
          />

          <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase mt-4">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 shadow-sm shadow-indigo-200 transition dark:hover:bg-indigo-400"
          >
            {loading ? 'Signing in...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>

          <p className="mt-4 text-sm text-center text-slate-500 dark:text-slate-400">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="ml-1 text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 font-medium underline underline-offset-2"
            >
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </button>
          </p>

          <div className="mt-6">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="w-full px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 shadow-sm shadow-indigo-200 transition dark:hover:bg-indigo-400"
            >
              {loading ? 'Signing in...' : 'Try Demo Account'}
            </button>
            <p className="mt-2 text-xs text-center text-slate-400 dark:text-slate-500">
              Demo: demo@schemachime.dev / DemoUser123!
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
    }
  };