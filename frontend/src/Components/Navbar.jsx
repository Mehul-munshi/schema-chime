import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';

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

export default function Navbar({ searchQuery, setSearchQuery }) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="w-full sticky top-0 z-30 flex items-center justify-between px-6 py-4 bg-white/80 dark:bg-[#090D16]/80 border-b border-slate-200/80 dark:border-white/10 backdrop-blur-md shadow-sm shadow-slate-100/50">
      <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-sans text-[27px] font-bold tracking-tight text-slate-900 dark:text-slate-100">Schema</span>
          <span className="font-sans text-[27px] font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-indigo-500 bg-clip-text text-transparent">Chime</span>
          <span className="animate-live-pulse inline-block w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] ml-2 translate-y-[4px]" aria-label="Live" />
        </div>
        <div className="flex items-center gap-4">
          <div className="relative hidden md:flex">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search endpoints..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-transparent transition w-64 dark:border-white/10 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:ring-indigo-500/30"
            />
          </div>
          <button
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition"
          >
            {theme === 'light' ? MOON_SVG : SUN_SVG}
          </button>
          {isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              <div className="hidden md:flex flex-col text-right">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{user.fullName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
              </div>
              <button
                onClick={() => { logout(); navigate('/login'); }}
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition"
              >
                Logout
              </button>
            </div>
          ) : null}
          <Link
            to="/endpoints/new"
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium flex items-center gap-2 hover:bg-indigo-500 dark:hover:bg-indigo-400 shadow-sm shadow-indigo-200 transition"
            aria-label="Add API Endpoint"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add API Endpoint
          </Link>
        </div>
      </div>
    </header>
  );
}
