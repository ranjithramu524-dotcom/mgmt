import { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Layers,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import StudentSelector from '../components/common/StudentSelector';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { hubApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';

const INTEREST_OPTIONS = [
  'Web Development',
  'Full-Stack',
  'Frontend',
  'Python & DSA',
  'Algorithms',
  'Databases & SQL',
  'Backend Systems',
  'Java & Enterprise',
  'Systems & C++',
  'Hardware & IoT',
  'Cloud & DevOps',
  'Artificial Intelligence',
  'Data Science',
  'Cybersecurity',
  'UI/UX Design',
  'Product Strategy',
];

const CAREER_GOALS = [
  'Full-Stack Software Engineer',
  'Frontend Architect',
  'Backend Engineer',
  'AI / ML Engineer',
  'Data Scientist',
  'Cloud / DevOps Engineer',
  'Cybersecurity Analyst',
  'Embedded / IoT Engineer',
  'Systems Engineer',
  'UI/UX Engineer',
  'Product Manager',
];

const LEVEL_BADGE = {
  Beginner: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  Intermediate: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  Advanced: 'bg-crimson-500/15 text-crimson-700 dark:text-crimson-300',
};

const PAGE_SIZE = 12;

export default function CourseRecommendationsPage() {
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [interests, setInterests] = useState(['Web Development', 'Full-Stack']);
  const [careerGoal, setCareerGoal] = useState('Full-Stack Software Engineer');
  const [preferredLevel, setPreferredLevel] = useState('All');
  const [topicFilter, setTopicFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 220);

  const [recommendations, setRecommendations] = useState([]);
  const [availableTopics, setAvailableTopics] = useState([]);
  const [totalCatalogSize, setTotalCatalogSize] = useState(100);
  const [levelBreakdown, setLevelBreakdown] = useState({ Beginner: 0, Intermediate: 0, Advanced: 0 });
  const [savedCourses, setSavedCourses] = useState([]);
  const [inferredSkills, setInferredSkills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);

  const fetchRecommendations = useCallback(
    async (studentId, activeInterests, goal, level, topic, search) => {
      try {
        setLoading(true);
        const data = await hubApi.getCourseRecommendations({
          studentId,
          interests: activeInterests.join(','),
          careerGoal: goal,
          preferredLevel: level,
          topic,
          search,
        });
        setRecommendations(data.recommendations || []);
        setAvailableTopics(data.availableTopics || []);
        if (data.totalCatalogSize) setTotalCatalogSize(data.totalCatalogSize);
        if (data.levelBreakdown) setLevelBreakdown(data.levelBreakdown);
        setSavedCourses(data.profile?.savedCourses || []);
        setInferredSkills(data.inferredSkills || []);
        setPage(1);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to fetch course recommendations.').message);
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchRecommendations(
      selectedStudentId,
      interests,
      careerGoal,
      preferredLevel,
      topicFilter,
      debouncedSearch
    );
  }, [
    selectedStudentId,
    interests,
    careerGoal,
    preferredLevel,
    topicFilter,
    debouncedSearch,
    fetchRecommendations,
  ]);

  const toggleInterest = (tag) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleSavePreferences = async () => {
    if (!selectedStudentId) return;
    try {
      const res = await hubApi.saveCareerPreferences({
        studentId: selectedStudentId,
        interests,
        careerGoal,
        preferredLevel,
      });
      setSavedCourses(res.data.savedCourses || []);
      toast.success(res.message, 'Preferences Saved');
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to save preferences.').message);
    }
  };

  const handleToggleCourse = async (course, statusOverride = null) => {
    if (!selectedStudentId) {
      toast.warning('Please register and select a student first.');
      return;
    }
    try {
      const res = await hubApi.saveCareerPreferences({
        studentId: selectedStudentId,
        interests,
        careerGoal,
        preferredLevel,
        toggleCourse: statusOverride ? { ...course, status: statusOverride } : course,
      });
      setSavedCourses(res.data.savedCourses || []);
      toast.success(res.message, 'Learning Plan Updated');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update learning plan.').message);
    }
  };

  const totalPages = Math.max(1, Math.ceil(recommendations.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleCourses = recommendations.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <StudentSelector
        selectedStudentId={selectedStudentId}
        onSelect={(id) => setSelectedStudentId(id)}
        label="Personalize Courses For"
      />

      {/* 100-Course Catalog Banner */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-obsidian-950 via-obsidian-900 to-crimson-700 p-5 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
            <Layers className="h-5 w-5 text-crimson-200" />
          </div>
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-crimson-200">
              <Sparkles className="h-3.5 w-3.5" />
              CourseFlow Learning Catalog
            </p>
            <h2 className="text-lg font-extrabold">
              {totalCatalogSize} Curated Courses Across {availableTopics.length || 10} Domains
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-white/10 px-3 py-1 text-emerald-200 ring-1 ring-white/15">
            Beginner: {levelBreakdown.Beginner}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 text-amber-200 ring-1 ring-white/15">
            Intermediate: {levelBreakdown.Intermediate}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 text-crimson-100 ring-1 ring-white/15">
            Advanced: {levelBreakdown.Advanced}
          </span>
        </div>
      </div>

      {/* Preference Engine Controls */}
      <div className="glass-card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-crimson-500/15 text-crimson-600 dark:text-crimson-300">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Interests, Skills & Career Goal Matcher
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ranks {totalCatalogSize} courses by department, resume skills, assessment scores, and career targets
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSavePreferences}
            disabled={!selectedStudentId}
            className="btn-primary py-2 text-xs"
          >
            <Target className="h-3.5 w-3.5" />
            Save Career Goals
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Target Career Role
            </label>
            <select
              value={careerGoal}
              onChange={(e) => setCareerGoal(e.target.value)}
              className="input-field"
            >
              {CAREER_GOALS.map((goal) => (
                <option key={goal} value={goal}>
                  {goal}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Topic / Domain
            </label>
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="input-field"
            >
              <option value="All">All 10 Domains ({totalCatalogSize})</option>
              {availableTopics.map((tp) => (
                <option key={tp} value={tp}>
                  {tp}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Difficulty Level
            </label>
            <select
              value={preferredLevel}
              onChange={(e) => setPreferredLevel(e.target.value)}
              className="input-field"
            >
              <option value="All">All Levels (Beginner–Advanced)</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Search Courses / Skills
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="e.g., Kubernetes, PyTorch, SQL..."
                className="input-field pl-9"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Select Technical Interests
          </label>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((tag) => {
              const active = interests.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-gradient-to-r from-crimson-700 to-crimson-500 text-white shadow-crimson'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-crimson-300 dark:border-rose-900/40 dark:bg-obsidian-900 dark:text-slate-300'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {inferredSkills.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-rose-100 pt-3 text-xs dark:border-rose-900/40">
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              Skills detected from Resume:
            </span>
            {inferredSkills.map((sk) => (
              <span
                key={sk}
                className="rounded-md bg-crimson-500/10 px-2 py-0.5 font-semibold text-crimson-700 dark:text-crimson-300"
              >
                {sk}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Recommendations Grid + Pagination */}
      {loading ? (
        <LoadingSpinner fullPage label="Ranking 100 courses for your profile..." />
      ) : recommendations.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No courses match your active filter combination
          </p>
          <button
            type="button"
            onClick={() => {
              setTopicFilter('All');
              setPreferredLevel('All');
              setSearchInput('');
            }}
            className="btn-secondary mt-4 text-xs"
          >
            Reset Topic & Search Filters
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing{' '}
              <strong className="text-slate-900 dark:text-white">
                {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, recommendations.length)}
              </strong>{' '}
              of <strong className="text-slate-900 dark:text-white">{recommendations.length}</strong>{' '}
              matched courses (sorted by Match %)
            </span>
            <span>
              Saved in Learning Plan:{' '}
              <strong className="text-crimson-600 dark:text-crimson-300">{savedCourses.length}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {visibleCourses.map((course) => {
              const savedItem = savedCourses.find((s) => s.courseCode === course.courseCode);
              return (
                <div
                  key={course.courseCode}
                  className="glass-card-hover flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs font-bold text-crimson-600 dark:text-crimson-300">
                          {course.courseCode} • {course.topic} • {course.provider}
                        </span>
                        <h3 className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                          {course.title}
                        </h3>
                      </div>
                      <div className="shrink-0 rounded-2xl bg-gradient-to-br from-crimson-700 to-crimson-500 px-3 py-1.5 text-center text-white shadow-crimson">
                        <span className="block text-sm font-extrabold">{course.matchScore}%</span>
                        <span className="block text-[9px] uppercase tracking-wider text-crimson-100">
                          Match
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {course.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {course.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-rose-200/80 bg-rose-50/50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-rose-900/40 dark:bg-obsidian-900/70 dark:text-rose-100"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {course.reasons.map((reason) => (
                        <span
                          key={reason}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-crimson-600 dark:text-crimson-300"
                        >
                          <Sparkles className="h-3 w-3" />
                          {reason}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-rose-100 pt-4 dark:border-rose-900/40">
                    <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          LEVEL_BADGE[course.level] || LEVEL_BADGE.Intermediate
                        }`}
                      >
                        {course.level}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {course.duration}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {savedItem && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleCourse(
                              course,
                              savedItem.status === 'Completed' ? 'In Progress' : 'Completed'
                            )
                          }
                          className="btn-secondary py-1.5 text-xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          {savedItem.status}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleCourse(course)}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        {savedItem ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5 text-crimson-600" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            Save Course
                          </>
                        )}
                      </button>
                      {course.courseUrl && (
                        <a
                          href={course.courseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open ${course.learningPlatform || 'course website'} to apply and learn`}
                          onClick={() =>
                            toast.info(
                              `Opening ${course.learningPlatform || 'course website'} for ${course.title}`,
                              'Redirecting to Course Website'
                            )
                          }
                          className="btn-primary py-1.5 text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Apply{course.learningPlatform ? ` • ${course.learningPlatform}` : ''}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="glass-card flex items-center justify-between px-5 py-3.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
