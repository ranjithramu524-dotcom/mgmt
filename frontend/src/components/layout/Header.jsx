import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Moon, Search, Sun, UserPlus, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { studentApi } from '../../services/api';
import Avatar from '../common/Avatar';

const PAGE_TITLES = [
  { path: '/', title: 'Dashboard Overview', subtitle: 'Real-time enrollment & campus metrics' },
  { path: '/register', title: 'Register New Student', subtitle: 'Onboard a student into MySQL' },
  { path: '/students', title: 'Manage Students', subtitle: 'Search, filter, edit, and export records' },
  { path: '/analytics', title: 'Enrollment Analytics', subtitle: 'Department, gender & growth insights' },
  { path: '/resume-builder', title: 'Resume Builder', subtitle: 'Build & export tailored student resumes as PDF' },
  { path: '/assessments', title: 'Skill Assessment', subtitle: 'Evaluate programming & technical proficiency' },
  { path: '/courses', title: 'Course Recommendations', subtitle: 'Smart learning paths aligned with career goals' },
  { path: '/alumni', title: 'Alumni Network', subtitle: 'Connect students with alumni mentors for guidance' },
  { path: '/certificates', title: 'Event Certificates', subtitle: 'Issue & download verified college event awards' },
  { path: '/portfolio-builder', title: 'Student Digital Portfolio', subtitle: 'Showcase projects, skills, certificates & shareable links' },
  { path: '/placements', title: 'Placement Tracking System', subtitle: 'Company drives, eligibility, interviews & offer records' },
  { path: '/verification', title: 'Smart Document Verification', subtitle: 'Upload certificates & ID proofs for admin approval' },
  { path: '/reminders', title: 'Smart Reminder System', subtitle: 'Exams, fee deadlines, assignments & attendance alerts' },
  { path: '/settings', title: 'System Settings', subtitle: 'Appearance, preferences & API status' },
];

export default function Header({ onOpenMobile }) {
  const { isDark, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const debouncedQuery = useDebounce(query, 260);
  const searchBoxRef = useRef(null);

  const matched =
    PAGE_TITLES.find((item) => item.path === location.pathname) ||
    (location.pathname.startsWith('/students/')
      ? { title: 'Student Profile', subtitle: 'Complete academic, personal & guardian dossier' }
      : { title: 'CourseFlow SIS', subtitle: 'Student Registration & Management System' });

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    let active = true;
    const runSearch = async () => {
      if (!debouncedQuery.trim()) {
        setResults([]);
        return;
      }
      try {
        setSearching(true);
        const res = await studentApi.searchStudents(debouncedQuery, { limit: 6 });
        if (active) {
          setResults(res.data || []);
          setDropdownOpen(true);
        }
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setSearching(false);
      }
    };
    runSearch();
    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  const handleSelectStudent = (student) => {
    setDropdownOpen(false);
    setQuery('');
    navigate(`/students/${student._id}`);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-rose-200/60 bg-white/80 px-4 py-3 backdrop-blur-xl dark:border-rose-900/40 dark:bg-obsidian-900/85 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobile}
            className="inline-flex rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-rose-50 dark:border-rose-900/40 dark:bg-obsidian-800 dark:text-rose-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              {matched.title}
            </h1>
            <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
              {matched.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Smart Quick Search */}
          <div ref={searchBoxRef} className="relative hidden md:block">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => query.trim() && setDropdownOpen(true)}
                placeholder="Smart search student..."
                className="w-60 rounded-xl border border-slate-200/90 bg-rose-50/40 py-2 pl-9 pr-8 text-xs text-slate-800 placeholder-slate-400 transition-all focus:w-72 focus:border-crimson-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-crimson-500/15 dark:border-rose-900/40 dark:bg-obsidian-800/90 dark:text-rose-50 dark:focus:bg-obsidian-800"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResults([]);
                    setDropdownOpen(false);
                  }}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Clear smart search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {dropdownOpen && query.trim() && (
              <div className="glass-card absolute right-0 mt-2 w-80 overflow-hidden border border-rose-200 bg-white p-1.5 shadow-2xl dark:border-rose-900/50 dark:bg-obsidian-800">
                {searching ? (
                  <p className="px-3 py-4 text-center text-xs text-slate-400">Searching records...</p>
                ) : results.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-slate-400">
                    No matching students found.
                  </p>
                ) : (
                  <div className="max-h-72 overflow-y-auto">
                    {results.map((student) => (
                      <button
                        key={student._id}
                        type="button"
                        onClick={() => handleSelectStudent(student)}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-crimson-50 dark:hover:bg-obsidian-700"
                      >
                        <Avatar src={student.profilePhoto} name={student.fullName} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {student.fullName}
                          </p>
                          <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {student.studentId} • {student.registerNumber}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-all hover:border-crimson-300 hover:text-crimson-600 dark:border-rose-900/40 dark:bg-obsidian-800 dark:text-rose-200 dark:hover:border-crimson-500/50 dark:hover:text-crimson-300"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle color mode"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link to="/register" className="btn-primary py-2">
            <UserPlus className="h-4 w-4" />
            <span className="hidden sm:inline">Add Student</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              if (user) {
                logout();
                toast.info('Signed out of CourseFlow.');
              }
              navigate('/login');
            }}
            title={user ? `Sign out (${user.fullName})` : 'Open Portal Login'}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-all hover:border-crimson-300 hover:text-crimson-600 dark:border-rose-900/40 dark:bg-obsidian-800 dark:text-rose-100 dark:hover:border-crimson-500/50 dark:hover:text-crimson-300"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden xl:inline">{user?.fullName?.split(' ')[0] || 'Sign In'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
