import { Award, Building2, Layers, TrendingUp } from 'lucide-react';
import { useStudentContext } from '../context/StudentContext';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import DepartmentBarChart from '../components/charts/DepartmentBarChart';
import GenderDonutChart from '../components/charts/GenderDonutChart';
import RegistrationTrendChart from '../components/charts/RegistrationTrendChart';

export default function AnalyticsPage() {
  const { stats, statsLoading } = useStudentContext();
  const {
    summary,
    genderStats,
    departmentStats,
    courseStats,
    yearStats,
    registrationTrend,
  } = stats;

  if (statsLoading && summary.totalStudents === 0) {
    return <LoadingSpinner fullPage label="Crunching enrollment analytics..." />;
  }

  const topDepartment = departmentStats[0]?.department || '—';
  const topDepartmentCount = departmentStats[0]?.count || 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Enrollment"
          value={summary.totalStudents}
          subtitle="Cumulative registered records"
          icon={TrendingUp}
          accent="crimson"
        />
        <StatCard
          title="Active Rate"
          value={
            summary.totalStudents
              ? `${Math.round((summary.activeStudents / summary.totalStudents) * 100)}%`
              : '0%'
          }
          subtitle={`${summary.activeStudents} active students`}
          icon={Award}
          accent="emerald"
        />
        <StatCard
          title="Departments Represented"
          value={departmentStats.length}
          subtitle="Across campus programs"
          icon={Building2}
          accent="obsidian"
        />
        <StatCard
          title="Largest Department"
          value={topDepartmentCount}
          subtitle={topDepartment}
          icon={Layers}
          accent="sky"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="glass-card p-6 xl:col-span-8">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Registration & Admission Velocity
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            6-month comparison of student registrations vs. admissions
          </p>
          <RegistrationTrendChart data={registrationTrend} />
        </div>

        <div className="glass-card p-6 xl:col-span-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Gender Composition
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Proportion of registered students by gender
          </p>
          <GenderDonutChart genderStats={genderStats} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="glass-card p-6 xl:col-span-7">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Department Distribution
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Total headcount across academic departments
          </p>
          <DepartmentBarChart data={departmentStats} />
        </div>

        <div className="glass-card p-6 xl:col-span-5">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Year of Study & Course Breakdown
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Active cohort distribution
          </p>

          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                By Academic Year
              </p>
              {yearStats.length === 0 ? (
                <p className="text-xs text-slate-400">No year statistics available.</p>
              ) : (
                <div className="space-y-2.5">
                  {yearStats.map((yr) => {
                    const pct = summary.totalStudents
                      ? Math.round((yr.count / summary.totalStudents) * 100)
                      : 0;
                    return (
                      <div key={yr.yearOfStudy}>
                        <div className="mb-1 flex justify-between text-xs font-semibold">
                          <span className="text-slate-700 dark:text-slate-200">
                            {yr.yearOfStudy}
                          </span>
                          <span className="text-crimson-600 dark:text-crimson-300">
                            {yr.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-rose-100 dark:bg-obsidian-900">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-crimson-700 to-crimson-400 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-slate-700/60">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Active vs. Inactive Status Report
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
                  <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                    Active Students
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                    {summary.activeStudents}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {summary.totalStudents
                      ? `${Math.round((summary.activeStudents / summary.totalStudents) * 100)}% of total`
                      : '0% of total'}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3">
                  <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                    Inactive Students
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                    {summary.inactiveStudents}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {summary.totalStudents
                      ? `${Math.round((summary.inactiveStudents / summary.totalStudents) * 100)}% of total`
                      : '0% of total'}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-slate-700/60">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Top Courses
              </p>
              {courseStats.length === 0 ? (
                <p className="text-xs text-slate-400">No course statistics available.</p>
              ) : (
                <div className="space-y-2">
                  {courseStats.slice(0, 5).map((item) => (
                    <div
                      key={item.course}
                      className="flex items-center justify-between rounded-xl bg-rose-50/60 px-3 py-2 text-xs dark:bg-obsidian-900/60"
                    >
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                        {item.course}
                      </span>
                      <span className="ml-2 rounded-md bg-crimson-500/15 px-2 py-0.5 font-bold text-crimson-600 dark:text-crimson-300">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
