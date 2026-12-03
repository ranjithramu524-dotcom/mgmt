import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Download,
  UserPlus,
  Eye,
  Pencil,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
  Power,
} from 'lucide-react';
import { useStudents } from '../hooks/useStudents';
import { useDebounce } from '../hooks/useDebounce';
import { useStudentContext } from '../context/StudentContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { studentApi, extractApiError } from '../services/api';
import {
  ALL_COURSES,
  DEPARTMENTS,
  GENDERS,
  STATUS_OPTIONS,
  YEARS_OF_STUDY,
} from '../utils/academicData';
import { exportStudentsToCsv } from '../utils/csvExport';
import Avatar from '../components/common/Avatar';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';

export default function ManageStudentsPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { notifyDataChanged } = useStudentContext();
  const { settings } = useTheme();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 280);

  const [department, setDepartment] = useState('All');
  const [course, setCourse] = useState('All');
  const [yearOfStudy, setYearOfStudy] = useState('All');
  const [gender, setGender] = useState('All');
  const [status, setStatus] = useState('All');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(settings.defaultPageSize || 10);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { students, pagination, loading, error, setParams } = useStudents({
    page: 1,
    limit: settings.defaultPageSize || 10,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  useEffect(() => {
    setParams({
      page,
      limit,
      search: debouncedSearch,
      department,
      course,
      yearOfStudy,
      gender,
      status,
      sortBy,
      sortOrder,
    });
  }, [
    page,
    limit,
    debouncedSearch,
    department,
    course,
    yearOfStudy,
    gender,
    status,
    sortBy,
    sortOrder,
    setParams,
  ]);

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearchInput('');
    setDepartment('All');
    setCourse('All');
    setYearOfStudy('All');
    setGender('All');
    setStatus('All');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  };

  const handleSortHeader = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleToggleStatus = async (student) => {
    try {
      const nextStatus = student.status === 'Active' ? 'Inactive' : 'Active';
      const res = await studentApi.updateStudentStatus(student._id, nextStatus);
      toast.success(res.message, 'Status Updated');
      notifyDataChanged();
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to update status.');
      toast.error(parsed.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await studentApi.deleteStudent(deleteTarget._id);
      toast.success(res.message, 'Student Deleted');
      setDeleteTarget(null);
      notifyDataChanged();
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to delete student.');
      toast.error(parsed.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const res = await studentApi.getStudents({
        page: 1,
        limit: 1000,
        search: debouncedSearch,
        department,
        course,
        yearOfStudy,
        gender,
        status,
        sortBy,
        sortOrder,
      });
      const records = res.data || [];
      if (!records.length) {
        toast.info('No student records match the current filters to export.');
        return;
      }
      exportStudentsToCsv(records, `courseflow-students-${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success(`Exported ${records.length} student record(s) to CSV.`, 'CSV Downloaded');
    } catch (err) {
      const parsed = extractApiError(err, 'CSV export failed.');
      toast.error(parsed.message);
    } finally {
      setExporting(false);
    }
  };

  const hasActiveFilters =
    searchInput.trim() !== '' ||
    department !== 'All' ||
    course !== 'All' ||
    yearOfStudy !== 'All' ||
    gender !== 'All' ||
    status !== 'All';

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="glass-card p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, Student ID, register no., or email..."
              className="input-field pl-10"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="btn-secondary py-2 text-xs">
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting || pagination.total === 0}
              className="btn-secondary py-2 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
            <Link to="/register" className="btn-primary py-2 text-xs">
              <UserPlus className="h-3.5 w-3.5" />
              Register Student
            </Link>
          </div>
        </div>

        {/* Filters & Sorting Row */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-slate-700/60 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Filter className="h-3 w-3" /> Department
            </label>
            <select value={department} onChange={handleFilterChange(setDepartment)} className="input-field py-2 text-xs">
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Course
            </label>
            <select value={course} onChange={handleFilterChange(setCourse)} className="input-field py-2 text-xs">
              <option value="All">All Courses</option>
              {ALL_COURSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Year
            </label>
            <select value={yearOfStudy} onChange={handleFilterChange(setYearOfStudy)} className="input-field py-2 text-xs">
              <option value="All">All Years</option>
              {YEARS_OF_STUDY.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Gender
            </label>
            <select value={gender} onChange={handleFilterChange(setGender)} className="input-field py-2 text-xs">
              <option value="All">All Genders</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Status
            </label>
            <select value={status} onChange={handleFilterChange(setStatus)} className="input-field py-2 text-xs">
              <option value="All">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Sort By
            </label>
            <select
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split(':');
                setSortBy(field);
                setSortOrder(order);
                setPage(1);
              }}
              className="input-field py-2 text-xs"
            >
              <option value="createdAt:desc">Newest Registered</option>
              <option value="createdAt:asc">Oldest Registered</option>
              <option value="fullName:asc">Name (A → Z)</option>
              <option value="fullName:desc">Name (Z → A)</option>
              <option value="studentId:asc">Student ID (Asc)</option>
              <option value="studentId:desc">Student ID (Desc)</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Records Table */}
      {loading ? (
        <LoadingSpinner fullPage label="Fetching student directory..." />
      ) : students.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No matching students' : 'No students registered yet'}
          description={
            hasActiveFilters
              ? 'Try clearing your search query or adjusting the department, year, or gender filters.'
              : 'Add your first student to populate the Student Management directory.'
          }
          onResetFilters={hasActiveFilters ? resetFilters : undefined}
        />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="border-b border-rose-200/70 bg-rose-50/60 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:border-rose-900/40 dark:bg-obsidian-900/70 dark:text-rose-200/80">
                <tr>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSortHeader('studentId')}
                      className="inline-flex items-center gap-1 hover:text-crimson-600"
                    >
                      Student ID
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSortHeader('fullName')}
                      className="inline-flex items-center gap-1 hover:text-crimson-600"
                    >
                      Student
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">Register No.</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Phone Number</th>
                  <th className="px-4 py-3.5">Year</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100/70 dark:divide-rose-950/60">
                {students.map((student) => (
                  <tr
                    key={student._id}
                    className="transition-colors hover:bg-crimson-50/40 dark:hover:bg-obsidian-900/50"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-crimson-600 dark:text-crimson-300">
                      {student.studentId}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/students/${student._id}`}
                        className="flex items-center gap-3 group"
                      >
                        <Avatar src={student.profilePhoto} name={student.fullName} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900 group-hover:text-crimson-600 dark:text-white dark:group-hover:text-crimson-300">
                            {student.fullName}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">{student.course}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                      {student.registerNumber}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {student.department}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {student.email}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {student.mobileNumber || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {student.yearOfStudy}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(student)}
                        title="Click to toggle Active / Inactive"
                        className="transition-transform hover:scale-105"
                      >
                        <StatusBadge status={student.status} />
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/students/${student._id}`)}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-crimson-500/10 hover:text-crimson-600 dark:text-slate-400 dark:hover:text-crimson-300"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/students/${student._id}?edit=true`)}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300"
                          title="Edit Student"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(student)}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-emerald-500/10 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-300"
                          title="Toggle Status"
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(student)}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                          title="Delete Student"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Showing{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {(pagination.page - 1) * pagination.limit + 1}
                </strong>{' '}
                –{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {Math.min(pagination.page * pagination.limit, pagination.total)}
                </strong>{' '}
                of{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {pagination.total}
                </strong>{' '}
                students
              </span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-rose-900/40 dark:bg-obsidian-900"
              >
                {[5, 10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} / page
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <span className="px-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Popup */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Student Record"
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove ${deleteTarget.fullName} (${deleteTarget.studentId}) from MySQL?`
            : ''
        }
        confirmText="Delete Permanently"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
