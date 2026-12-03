import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  MapPin,
  MessageSquarePlus,
  Plus,
  Search,
  Send,
  UserPlus,
  X,
} from 'lucide-react';
import StudentSelector from '../components/common/StudentSelector';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Avatar from '../components/common/Avatar';
import { hubApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DEPARTMENTS, formatDate } from '../utils/academicData';

export default function AlumniNetworkPage() {
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [alumni, setAlumni] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');

  // Mentorship modal state
  const [connectTarget, setConnectTarget] = useState(null);
  const [topic, setTopic] = useState('Career Roadmap & Interview Prep');
  const [preferredSlot, setPreferredSlot] = useState('Weekends • 6:00 PM – 8:00 PM');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  // Add alumni modal state
  const [showAddAlumni, setShowAddAlumni] = useState(false);
  const [newAlumni, setNewAlumni] = useState({
    fullName: '',
    graduationYear: 2022,
    department: DEPARTMENTS[0],
    company: '',
    role: '',
    location: '',
    expertise: '',
    email: '',
    bio: '',
  });
  const [addingAlumni, setAddingAlumni] = useState(false);

  const loadDirectory = useCallback(async () => {
    try {
      setLoading(true);
      const data = await hubApi.getAlumniDirectory({
        search,
        department,
        studentId: selectedStudentId,
      });
      setAlumni(data.alumni || []);
      setRequests(data.requests || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load alumni network.').message);
    } finally {
      setLoading(false);
    }
  }, [search, department, selectedStudentId, toast]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      toast.warning('Please register and select a student first.');
      return;
    }
    try {
      setSending(true);
      const res = await hubApi.requestMentorship({
        studentId: selectedStudentId,
        alumniId: connectTarget._id,
        topic,
        message,
        preferredSlot,
      });
      toast.success(res.message, 'Mentorship Requested');
      setConnectTarget(null);
      setMessage('');
      loadDirectory();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to send mentorship request.').message);
    } finally {
      setSending(false);
    }
  };

  const handleUpdateStatus = async (reqId, status) => {
    try {
      const res = await hubApi.updateMentorshipStatus(reqId, status);
      toast.success(res.message);
      loadDirectory();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to update status.').message);
    }
  };

  const handleCreateAlumni = async (e) => {
    e.preventDefault();
    try {
      setAddingAlumni(true);
      const res = await hubApi.createAlumni(newAlumni);
      toast.success(res.message, 'Alumni Added');
      setShowAddAlumni(false);
      setNewAlumni({
        fullName: '',
        graduationYear: 2022,
        department: DEPARTMENTS[0],
        company: '',
        role: '',
        location: '',
        expertise: '',
        email: '',
        bio: '',
      });
      loadDirectory();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to register alumni mentor.').message);
    } finally {
      setAddingAlumni(false);
    }
  };

  return (
    <div className="space-y-6">
      <StudentSelector
        selectedStudentId={selectedStudentId}
        onSelect={(id) => setSelectedStudentId(id)}
        label="Connect Mentors For Student"
      />

      {/* Search & Add Mentor Bar */}
      <div className="glass-card flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search alumni by name, company, role, or skill..."
              className="input-field pl-10"
            />
          </div>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="input-field w-full sm:w-56"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowAddAlumni(true)}
          className="btn-primary shrink-0"
        >
          <UserPlus className="h-4 w-4" />
          Add Alumni Mentor
        </button>
      </div>

      {/* Alumni Grid */}
      {loading && alumni.length === 0 ? (
        <LoadingSpinner fullPage label="Loading alumni mentorship directory..." />
      ) : alumni.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-crimson-500/15 text-crimson-600 dark:text-crimson-300">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            No Alumni Mentors Added Yet
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            The directory starts empty without default profiles. Add real alumni mentors from your institution to enable mentorship requests.
          </p>
          <button
            type="button"
            onClick={() => setShowAddAlumni(true)}
            className="btn-primary mt-4 py-2 text-xs"
          >
            <UserPlus className="h-4 w-4" />
            Add Alumni Mentor
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {alumni.map((mentor) => (
            <div key={mentor._id} className="glass-card-hover flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={mentor.fullName} size="md" />
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                        {mentor.fullName}
                      </h3>
                      <p className="truncate text-xs font-semibold text-crimson-600 dark:text-crimson-300">
                        {mentor.role}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-crimson-500/12 px-2 py-1 font-mono text-[11px] font-bold text-crimson-700 dark:text-crimson-300">
                    Class of {mentor.graduationYear}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                    <Building2 className="h-3.5 w-3.5 text-crimson-500" />
                    {mentor.company}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {mentor.location}
                  </span>
                </div>

                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <GraduationCap className="h-3.5 w-3.5" />
                  {mentor.department}
                </p>

                {mentor.bio && (
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {mentor.bio}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(mentor.expertise || []).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-rose-200/80 bg-rose-50/50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-rose-900/40 dark:bg-obsidian-900/70 dark:text-rose-100"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-rose-100 pt-4 dark:border-rose-900/40">
                <button
                  type="button"
                  onClick={() => setConnectTarget(mentor)}
                  className="btn-primary w-full py-2 text-xs"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  Request Mentorship
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Mentorship Requests History */}
      <div className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-crimson-600 dark:text-crimson-300" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Active Mentorship & Networking Requests
          </h3>
        </div>

        {requests.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No mentorship requests sent yet. Choose an alumni mentor above to connect!
          </p>
        ) : (
          <div className="space-y-3">
            {requests.map((reqItem) => (
              <div
                key={reqItem._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-100 bg-rose-50/30 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/50"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {reqItem.student?.fullName} → {reqItem.alumni?.fullName}
                    </span>
                    <span className="text-xs font-medium text-crimson-600 dark:text-crimson-300">
                      ({reqItem.alumni?.company})
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        reqItem.status === 'Completed'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : reqItem.status === 'Accepted'
                          ? 'bg-crimson-500/15 text-crimson-700 dark:text-crimson-300'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {reqItem.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Topic: {reqItem.topic} • Slot: {reqItem.preferredSlot}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    “{reqItem.message}” • Sent {formatDate(reqItem.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {reqItem.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(reqItem._id, 'Accepted')}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-crimson-600" />
                      Mark Accepted
                    </button>
                  )}
                  {reqItem.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(reqItem._id, 'Completed')}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      Complete Session
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Request Mentorship Modal */}
      {connectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-950/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSendRequest}
            className="glass-card w-full max-w-lg border border-rose-200 bg-white p-6 shadow-2xl dark:border-rose-900/50 dark:bg-obsidian-800 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Connect with {connectTarget.fullName}
                </h3>
                <p className="text-xs text-crimson-600 dark:text-crimson-300">
                  {connectTarget.role} at {connectTarget.company}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConnectTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 dark:hover:bg-obsidian-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Mentorship Topic</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="input-field"
              >
                <option>Career Roadmap & Interview Prep</option>
                <option>Resume & Portfolio Critique</option>
                <option>Internship & Placement Guidance</option>
                <option>Technical Project Architecture</option>
                <option>Higher Studies & Research Advice</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Preferred Time Slot</label>
              <input
                type="text"
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Introduction Message *</label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Briefly introduce your goals and what guidance you are looking for..."
                className="input-field resize-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConnectTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={sending} className="btn-primary">
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Alumni Modal */}
      {showAddAlumni && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-950/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateAlumni}
            className="glass-card max-h-[90vh] w-full max-w-xl overflow-y-auto border border-rose-200 bg-white p-6 shadow-2xl dark:border-rose-900/50 dark:bg-obsidian-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Add Alumni Mentor to Network
              </h3>
              <button
                type="button"
                onClick={() => setShowAddAlumni(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 dark:hover:bg-obsidian-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Full Name *"
                value={newAlumni.fullName}
                onChange={(e) => setNewAlumni({ ...newAlumni, fullName: e.target.value })}
                className="input-field"
              />
              <input
                required
                type="email"
                placeholder="Alumni Email *"
                value={newAlumni.email}
                onChange={(e) => setNewAlumni({ ...newAlumni, email: e.target.value })}
                className="input-field"
              />
              <input
                required
                placeholder="Company *"
                value={newAlumni.company}
                onChange={(e) => setNewAlumni({ ...newAlumni, company: e.target.value })}
                className="input-field"
              />
              <input
                required
                placeholder="Current Role *"
                value={newAlumni.role}
                onChange={(e) => setNewAlumni({ ...newAlumni, role: e.target.value })}
                className="input-field"
              />
              <select
                value={newAlumni.department}
                onChange={(e) => setNewAlumni({ ...newAlumni, department: e.target.value })}
                className="input-field"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                min="1990"
                max="2026"
                placeholder="Graduation Year *"
                value={newAlumni.graduationYear}
                onChange={(e) => setNewAlumni({ ...newAlumni, graduationYear: e.target.value })}
                className="input-field"
              />
              <input
                placeholder="Location (e.g., Bengaluru)"
                value={newAlumni.location}
                onChange={(e) => setNewAlumni({ ...newAlumni, location: e.target.value })}
                className="input-field"
              />
              <input
                placeholder="Expertise (comma separated)"
                value={newAlumni.expertise}
                onChange={(e) => setNewAlumni({ ...newAlumni, expertise: e.target.value })}
                className="input-field"
              />
            </div>

            <textarea
              rows={2}
              placeholder="Short mentor bio..."
              value={newAlumni.bio}
              onChange={(e) => setNewAlumni({ ...newAlumni, bio: e.target.value })}
              className="input-field resize-none"
            />

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddAlumni(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={addingAlumni} className="btn-primary">
                <Plus className="h-4 w-4" />
                {addingAlumni ? 'Saving...' : 'Save Alumni Mentor'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
