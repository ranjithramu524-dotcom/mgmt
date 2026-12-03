import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  BarChart3,
  Settings,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useStudentContext } from '../../context/StudentContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/register', label: 'Register Student', icon: UserPlus },
  { to: '/students', label: 'Manage Students', icon: Users },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { settings } = useTheme();
  const { stats } = useStudentContext();

  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between bg-gradient-to-b from-obsidian-950 via-obsidian-900 to-[#280811] text-rose-100">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <NavLink
            to="/"
            onClick={onCloseMobile}
            className="flex items-center gap-3 overflow-hidden"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-crimson-500 to-crimson-700 text-white shadow-crimson">
              <GraduationCap className="h-5 w-5" />
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <span className="block truncate text-base font-extrabold tracking-tight text-white">
                  CourseFlow
                </span>
                <span className="block truncate text-[10px] font-semibold uppercase tracking-widest text-crimson-300">
                  Student OS
                </span>
              </div>
            )}
          </NavLink>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-rose-300 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden rounded-lg p-1.5 text-rose-300 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        <nav className="mt-5 space-y-1.5 px-3" aria-label="Primary navigation">
          {(!collapsed || isMobile) && (
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-rose-300/70">
              Main Menu
            </p>
          )}
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onCloseMobile}
              title={collapsed && !isMobile ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-crimson-600 to-crimson-500 text-white shadow-crimson'
                    : 'text-rose-100/80 hover:bg-white/10 hover:text-white'
                } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
              {(!collapsed || isMobile) && to === '/students' && (
                <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white">
                  {stats.summary.totalStudents}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="p-3">
        {!collapsed || isMobile ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold text-crimson-300">
              <Sparkles className="h-4 w-4" />
              <span>{settings.academicYear}</span>
            </div>
            <p className="mt-1 truncate text-xs font-medium text-white">
              {settings.institutionName}
            </p>
            <p className="mt-1 text-[11px] text-rose-200/70">
              {stats.summary.activeStudents} active • {stats.summary.inactiveStudents} inactive
            </p>
          </div>
        ) : (
          <div className="flex justify-center py-2" title={settings.institutionName}>
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20" />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-rose-900/20 transition-all duration-300 lg:block ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-obsidian-950/75 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {navContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
