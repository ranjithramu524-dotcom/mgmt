import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Sparkles,
  UserPlus,
  Building2,
  ArrowUpRight,
  Clock,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { useStudentContext } from '../context/StudentContext';
import StatCard from '../components/common/StatCard';
import Avatar from '../components/common/Avatar';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import RegistrationTrendChart from '../components/charts/RegistrationTrendChart';
import DepartmentBarChart from '../components/charts/DepartmentBarChart';
import GenderDonutChart from '../components/charts/GenderDonutChart';
import { formatDate } from '../utils/academicData';

export default function DashboardPage() {
  const { stats, statsLoading, statsError, refreshStats } = useStudentContext();
  const { summary, genderStats, departmentStats, registrationTrend, recentStudents, activityTimeline } =
    stats;

  if (statsLoading && summary.totalStudents === 0 && !statsError) {
    return <LoadingSpinner fullPage label="Loading live campus analytics..." />;
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner with Quick Action */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-crimson-700 p-6 text-white shadow-xl sm:p-8">
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-crimson-500/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-rose-500/20 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-crimson-400/35 bg-crimson-500/20 px-3 py-1 text-xs font-semibold text-crimson-100">
              <Sparkles className="h-3.5 w-3.5" />
              Live MySQL Student Registry
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Student Operations Command Center
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-rose-100/80">
              Monitor real-time enrollments, department distribution, gender demographics, and
              recent admissions across your institution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={refreshStats}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20"
            >
              <RefreshCw className={`h-4 w-4 ${statsLoading ? 'animate-spin' : ''}`} />
              Sync Stats
            </button>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-obsidian-900 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-crimson-50"
            >
              <UserPlus className="h-4 w-4 text-crimson-600" />
              Add New Student
            </Link>
          </div>
        </div>
      </section>

      {statsError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
          {statsError}
        </div>
      )}

      {/* Primary KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Registered"
          value={summary.totalStudents}
          subtitle={`${departmentStats.length} active departments`}
          icon={Users}
          accent="crimson"
          trendLabel="Synced directly from MySQL"
        />
        <StatCard
          title="Active Students"
          value={summary.activeStudents}
          subtitle={`${summary.inactiveStudents} currently inactive`}
          icon={UserCheck}
          accent="emerald"
          trendLabel={
            summary.totalStudents
              ? `${Math.round((summary.activeStudents / summary.totalStudents) * 100)}% active enrollment rate`
              : 'No active enrollments yet'
          }
        />
        <StatCard
          title="Recently Registered"
          value={summary.recentlyRegisteredCount}
          subtitle={`${summary.recentlyRegistered7d} in the last 7 days`}
          icon={Clock}
          accent="sky"
          trendLabel="Last 30 days onboarding"
        />
        <StatCard
          title="Male / Female Ratio"
          value={`${genderStats.Male} / ${genderStats.Female}`}
          subtitle={
            genderStats.Other > 0
              ? `${genderStats.Other} Other recorded`
              : 'Gender diversity distribution'
          }
          icon={Building2}
          accent="obsidian"
          trendLabel={
            summary.totalStudents
              ? `${Math.round((genderStats.Female / summary.totalStudents) * 100)}% Female • ${Math.round(
                  (genderStats.Male / summary.totalStudents) * 100
                )}% Male`
              : 'Awaiting student records'
          }
        />
      </section>

      {/* Analytics Charts Grid */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="glass-card p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Registration Analytics
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                6-month student registrations & admissions trend
              </p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-crimson-600 hover:text-crimson-700 dark:text-crimson-300"
            >
              Deep Analytics
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <RegistrationTrendChart data={registrationTrend} />
        </div>

        <div className="glass-card p-6 xl:col-span-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Gender Demographics
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live breakdown across Male, Female, and Other
            </p>
          </div>
          <GenderDonutChart genderStats={genderStats} />
        </div>
      </section>

      {/* Department-Wise Statistics + Timeline */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="glass-card p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Department-Wise Student Statistics
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enrollment distribution by academic department
              </p>
            </div>
          </div>
          <DepartmentBarChart data={departmentStats} />
        </div>

        <div className="glass-card p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Registration Activity Timeline
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest registrations and profile updates
              </p>
            </div>
            <Activity className="h-4 w-4 text-crimson-500" />
          </div>

          {!activityTimeline.length ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Activity will appear here as students are registered or updated.
            </p>
          ) : (
            <div className="space-y-3.5">
              {activityTimeline.slice(0, 6).map((item) => (
                <Link
                  key={`${item._id}-${item.timestamp}`}
                  to={`/students/${item._id}`}
                  className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50/40 p-2.5 transition-all hover:border-crimson-300 hover:bg-white dark:border-rose-900/40 dark:bg-obsidian-900/50 dark:hover:border-crimson-500/40 dark:hover:bg-obsidian-800"
                >
                  <Avatar src={item.profilePhoto} name={item.fullName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {item.fullName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {item.action} • {item.department}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-md bg-crimson-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-crimson-600 dark:text-crimson-300">
                      {item.studentId}
                    </span>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {formatDate(item.timestamp)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Student Registrations */}
      <section className="glass-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Student Registrations
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Most recently enrolled students in the database
            </p>
          </div>
          <Link to="/students" className="btn-secondary py-2 text-xs">
            View All Students
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentStudents.length === 0 ? (
          <EmptyState
            title="No students registered yet"
            description="Your MySQL students table is currently empty. Add your first student to unlock live charts and directory management."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {recentStudents.map((student) => (
              <Link
                key={student._id}
                to={`/students/${student._id}`}
                className="group rounded-2xl border border-rose-200/70 bg-white/75 p-4 transition-all hover:-translate-y-0.5 hover:border-crimson-400 hover:shadow-md dark:border-rose-900/40 dark:bg-obsidian-900/60 dark:hover:border-crimson-500/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={student.profilePhoto} name={student.fullName} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 group-hover:text-crimson-600 dark:text-white dark:group-hover:text-crimson-300">
                        {student.fullName}
                      </p>
                      <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                        {student.studentId} • {student.registerNumber}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={student.status} />
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-700/50 dark:text-slate-400">
                  <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                    {student.department}
                  </span>
                  <span className="shrink-0">{student.yearOfStudy}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
