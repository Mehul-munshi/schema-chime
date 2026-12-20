import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { runGuestCheck } from '../api';
import { useAuth } from '../context/AuthContext';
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
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [formErrors, setFormErrors] = useState({});

  const [guestUrl, setGuestUrl] = useState('');
  const [guestMethod, setGuestMethod] = useState('GET');
  const [guestResult, setGuestResult] = useState(null);
  const [guestLoading, setGuestLoading] = useState(false);
  const [guestError, setGuestError] = useState('');
  const [guestChecksUsed, setGuestChecksUsed] = useState(() => {
    const saved = localStorage.getItem('schemachime_guest_checks');
    return saved ? parseInt(saved, 10) : 0;
  });

  const showDemoLogin = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';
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

  const handleGuestCheck = async () => {
    const trimmedUrl = guestUrl.trim();
    if (!trimmedUrl) {
      setGuestError('URL is required');
      return;
    }
    if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      setGuestError('URL must start with http:// or https://');
      return;
    }

    setGuestLoading(true);
    setGuestError('');
    setGuestResult(null);
    try {
      const result = await runGuestCheck({ url: trimmedUrl, httpMethod: guestMethod });
      setGuestResult(result);
      const used = Math.max(0, 3 - result.checksRemaining);
      setGuestChecksUsed(used);
      localStorage.setItem('schemachime_guest_checks', String(used));
    } catch (err) {
      setGuestError(err.message || 'Guest check failed');
      if (err.message && err.message.includes('Free trial limit')) {
        setGuestChecksUsed(3);
        localStorage.setItem('schemachime_guest_checks', '3');
      }
    } finally {
      setGuestLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const nextErrors = {};
    const emailTrimmed = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailTrimmed) {
      nextErrors.email = 'Please enter a valid email address';
    } else if (!emailRegex.test(emailTrimmed)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (mode === 'login') {
      if (!password) {
        nextErrors.password = 'Password is required';
      }
    } else {
      if (!fullName.trim()) {
        nextErrors.fullName = 'Full name is required';
      }
      if (password.length < 8) {
        nextErrors.password = 'Password must be at least 8 characters';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      setLoading(false);
      return;
    }

    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/');
      } else {
        await register(fullName, email, password);
        setMode('login');
        setSuccessMessage('Account created! Please sign in.');
        setPassword('');
        setFormErrors({});
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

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

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-2">
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            {mode === 'login'
              ? 'Sign in to your Schema Chime account'
              : 'Join us to start monitoring your endpoints'}
          </p>

          {successMessage && (
            <div className="mb-4 bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg text-sm dark:bg-blue-900/20 dark:border-blue-500/30 dark:text-blue-400">
              {successMessage}
            </div>
          )}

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
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (formErrors.fullName) {
                    setFormErrors((prev) => ({ ...prev, fullName: null }));
                  }
                }}
                placeholder="Jane Doe"
                aria-describedby="fullName-error"
                aria-invalid={Boolean(formErrors.fullName)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
              />
              {formErrors.fullName && (
                <p id="fullName-error" className="text-xs text-red-600 dark:text-red-400 mt-1" role="alert">
                  {formErrors.fullName}
                </p>
              )}
            </>
          ) : null}

          <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase">Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (formErrors.email) {
                setFormErrors((prev) => ({ ...prev, email: null }));
              }
            }}
            placeholder="you@example.com"
            aria-describedby="email-error"
            aria-invalid={Boolean(formErrors.email)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
          />
          {formErrors.email && (
            <p id="email-error" className="text-xs text-red-600 dark:text-red-400 mt-1" role="alert">
              {formErrors.email}
            </p>
          )}

          <label className="block text-xs font-medium tracking-wider text-slate-600 mb-1 dark:text-slate-400 uppercase mt-4">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (formErrors.password) {
                setFormErrors((prev) => ({ ...prev, password: null }));
              }
            }}
            placeholder="••••••••"
            aria-describedby="password-error"
            aria-invalid={Boolean(formErrors.password)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
          />
          {formErrors.password && (
            <p id="password-error" className="text-xs text-red-600 dark:text-red-400 mt-1" role="alert">
              {formErrors.password}
            </p>
          )}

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
              onClick={() => {
                setFormErrors({});
                setSuccessMessage('');
                setMode(mode === 'login' ? 'register' : 'login');
              }}
              className="ml-1 text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 font-medium underline underline-offset-2"
            >
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </button>
          </p>

          {showDemoLogin && (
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
          )}
        </form>

        {guestChecksUsed >= 3 ? (
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-white/10">
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-sm dark:bg-amber-900/20 dark:border-amber-500/30 dark:text-amber-300">
              Free trial limit reached (3 checks).{' '}
              <button
                type="button"
                onClick={() => navigate('/')}
                className="text-amber-600 hover:underline dark:text-amber-400 font-medium underline underline-offset-2"
              >
                Sign up
              </button>
              to monitor APIs continuously and receive email alerts.
            </div>
          </div>
        ) : (
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-white/10">
            <h3 className="text-sm font-semibold tracking-wider text-slate-900 dark:text-slate-100 mb-2 uppercase">
              Try without signing up
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Run up to 3 free schema checks. No account required.
            </p>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="url"
                  value={guestUrl}
                  onChange={(e) => setGuestUrl(e.target.value)}
                  placeholder="https://api.example.com/v1/users"
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
                />
                <select
                  value={guestMethod}
                  onChange={(e) => setGuestMethod(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                </select>
                <button
                  type="button"
                  onClick={handleGuestCheck}
                  disabled={guestLoading}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition dark:hover:bg-indigo-400"
                >
                  {guestLoading ? 'Checking...' : 'Run Check'}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {3 - guestChecksUsed} free check{3 - guestChecksUsed !== 1 ? 's' : ''} remaining
              </p>
            </div>

            {guestError && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm dark:bg-rose-900/20 dark:border-rose-500/30 dark:text-rose-400">
                {guestError}
              </div>
            )}

            {guestResult && (
              <div className="mt-4 bg-slate-50 border border-slate-200 rounded-lg p-4 dark:bg-[#0F172A] dark:border-white/10">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">HTTP Status</span>
                  <span className={`text-xs font-mono ${guestResult.httpStatus > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                    {guestResult.httpStatus ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Checks Remaining</span>
                  <span className="text-xs font-mono text-indigo-700 dark:text-indigo-400">
                    {guestResult.checksRemaining}
                  </span>
                </div>
                {guestResult.rawPayloadPreview && (
                  <div className="mt-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1">Raw Payload Preview</span>
                    <pre className="text-xs text-slate-700 dark:text-slate-300 break-all p-2 bg-slate-100 dark:bg-white/[0.03] rounded overflow-x-auto">
                      {guestResult.rawPayloadPreview}
                    </pre>
                  </div>
                )}
                {guestResult.extractedSchemaJson && (
                  <div className="mt-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1">Extracted Schema</span>
                    <pre className="text-xs text-slate-700 dark:text-slate-300 break-all p-2 bg-slate-100 dark:bg-white/[0.03] rounded overflow-x-auto">
                      {guestResult.extractedSchemaJson}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}